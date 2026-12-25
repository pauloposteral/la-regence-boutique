// "Loja online" of the LR PDV: the paid orders and the months of the club, the label of the Correios and the
// posting. Called by the server of the LR PDV with the session of the person; see _shared/pdvStaff.ts.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { z } from "npm:zod@3.23.8";
import { CLUB_PRICES } from "../_shared/clubPrices.ts";
import { dispatchCycle, dispatchOrder } from "../_shared/dispatch.ts";
import { buyLabel, checkLabel, LabelRefusal, type LabelPatch, type LabelRecord, type LabelStore } from "../_shared/labelFlow.ts";
import { CarrierError, carrierClient, cartPayload, missingForLabel, quotePayload, trackingUrl, type CarrierCall, type LabelItem, type Recipient } from "../_shared/melhorEnvio.ts";
import { adminClient } from "../_shared/notify.ts";
import { isValidCpf, isValidPhone, onlyDigits } from "../_shared/orderRecipient.ts";
import {
  cycleItems, cycleRecipient, cycleShipment, orderItems, orderRecipient, orderShipment, type CycleRow, type OrderRow, type Person, type ShipmentKind,
} from "../_shared/pdvShipments.ts";
import { readPdvStaff, type PdvStaff } from "../_shared/pdvStaff.ts";
import { callerKey, checkRateLimit } from "../_shared/rateLimit.ts";
import { offeredServices } from "../_shared/shippingServices.ts";
import { getCustomer } from "../_shared/subscriptions.ts";

const SENT_DAYS = 15;
const STALE_CLAIM_MS = 2 * 60_000;
const ORDER_FIELDS = "id, order_number, created_at, status, total, metodo_pagamento, endereco_entrega, email_visitante, user_id, presente, mensagem_presente, codigo_rastreamento, itens_pedido(quantidade, preco_unitario, produtos(nome, peso_padrao), variantes(moagem, peso))";
const CYCLE_FIELDS = "id, numero, created_at, status, despachar_ate, codigo_rastreio, endereco_snapshot, preferencias_snapshot, user_id, assinaturas!inner(tipo, preco, moagem, telefone_contato, endereco_entrega, stripe_price_id, produtos(nome))";
const LABEL_FIELDS = "id, pedido_id, ciclo_id, status, me_order_id, servico, custo, etiqueta_url, codigo_rastreio, erro, updated_at";

// No CORS header on purpose: only a server talks to this function.
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const target = { tipo: z.enum(["pedido", "clube"]), id: z.string().uuid() };
const parcel = z.object({ altura: z.number().min(1).max(100), largura: z.number().min(8).max(100), comprimento: z.number().min(13).max(100), peso: z.number().min(0.05).max(30) });
const Input = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("listar") }),
  z.object({ acao: z.literal("completar"), ...target, cpf: z.string().max(20).optional(), telefone: z.string().max(20).optional() }),
  z.object({ acao: z.literal("cotar"), ...target, volume: parcel.optional() }),
  z.object({ acao: z.literal("comprar"), ...target, servico: z.string().regex(/^\d{1,4}$/), preco: z.number().positive().max(1000), volume: parcel, nfe: z.string().max(60).optional() }),
  z.object({ acao: z.literal("conferir"), ...target }),
  z.object({ acao: z.literal("postar"), ...target, transportadora: z.string().trim().max(60).optional(), rastreio: z.string().trim().max(60).optional() }),
]);
type Target = { tipo: ShipmentKind; id: string };
type Volume = z.infer<typeof parcel>;

class NotFound extends Error {}

async function personOf(supabase: SupabaseClient, userId: string | null): Promise<Person | null> {
  if (!userId) return null;
  const [customer, { data }] = await Promise.all([getCustomer(userId), supabase.from("profiles").select("cpf").eq("user_id", userId).maybeSingle()]);
  return { nome: customer.nome, email: customer.email, telefone: customer.telefone, cpf: (data?.cpf as string) || "" };
}

async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

type WithUser<T> = T & { user_id: string | null };
type LabelRow = LabelRecord & { pedido_id: string | null; ciclo_id: string | null };

async function list(supabase: SupabaseClient) {
  const since = new Date(Date.now() - SENT_DAYS * 86_400_000).toISOString();
  const orders = () => supabase.from("pedidos").select(ORDER_FIELDS);
  const cycles = () => supabase.from("assinatura_ciclos").select(CYCLE_FIELDS).in("assinaturas.stripe_price_id", Object.keys(CLUB_PRICES));
  const [openOrders, sentOrders, openCycles, sentCycles, labels] = await Promise.all([
    rows<WithUser<OrderRow>>(orders().in("status", ["pago", "confirmado", "preparando", "torrando", "embalando"]).order("created_at").limit(200)),
    rows<WithUser<OrderRow>>(orders().in("status", ["enviado", "saiu_para_entrega", "entregue"]).gte("updated_at", since).order("updated_at", { ascending: false }).limit(50)),
    rows<WithUser<CycleRow>>(cycles().in("status", ["awaiting_address", "ready_to_ship", "problem"]).order("created_at").limit(200)),
    rows<WithUser<CycleRow>>(cycles().in("status", ["shipped", "delivered"]).gte("updated_at", since).order("updated_at", { ascending: false }).limit(50)),
    rows<LabelRow>(supabase.from("envios").select(LABEL_FIELDS).order("created_at", { ascending: false }).limit(500)),
  ]);
  const labelOf = new Map(labels.map((label) => [label.pedido_id ?? label.ciclo_id, label]));
  const people = new Map<string, Person | null>();
  await Promise.all([...new Set([...openOrders, ...sentOrders, ...openCycles, ...sentCycles].map((row) => row.user_id).filter(Boolean) as string[])]
    .map(async (id) => people.set(id, await personOf(supabase, id))));
  const person = (id: string | null) => (id ? people.get(id) ?? null : null);
  return {
    envios: [
      ...[...openOrders, ...sentOrders].map((row) => orderShipment(row, person(row.user_id), labelOf.get(row.id) ?? null)),
      ...[...openCycles, ...sentCycles].map((row) => cycleShipment(row, person(row.user_id), labelOf.get(row.id) ?? null)),
    ],
  };
}

interface Loaded { to: Recipient; items: LabelItem[]; service: string | null; reference: string; address: Record<string, unknown>; sent: boolean; label: LabelRecord | null }

async function load(supabase: SupabaseClient, { tipo, id }: Target): Promise<Loaded> {
  const [label] = await rows<LabelRow>(supabase.from("envios").select(LABEL_FIELDS).eq(tipo === "pedido" ? "pedido_id" : "ciclo_id", id).limit(1));
  if (tipo === "pedido") {
    const [order] = await rows<WithUser<OrderRow>>(supabase.from("pedidos").select(ORDER_FIELDS).eq("id", id).limit(1));
    // An order that was not paid, was cancelled or was refunded never leaves from here.
    if (!order || ["pendente", "cancelado", "reembolsado"].includes(order.status)) throw new NotFound("Este pedido não está mais para envio.");
    const shipment = orderShipment(order, null, label ?? null);
    return {
      to: orderRecipient(order, await personOf(supabase, order.user_id)), items: orderItems(order), service: shipment.envio.id,
      reference: `Pedido ${shipment.numero}`, address: order.endereco_entrega ?? {}, sent: shipment.etapa === "enviado", label: label ?? null,
    };
  }
  const [cycle] = await rows<WithUser<CycleRow>>(supabase.from("assinatura_ciclos").select(CYCLE_FIELDS).in("assinaturas.stripe_price_id", Object.keys(CLUB_PRICES)).eq("id", id).limit(1));
  if (!cycle) throw new NotFound("Este mês do Clube não foi encontrado.");
  return {
    to: cycleRecipient(cycle, await personOf(supabase, cycle.user_id)), items: cycleItems(cycle), service: "1", reference: `Clube ${cycle.id.slice(0, 8)}`,
    address: cycle.endereco_snapshot ?? cycle.assinaturas?.endereco_entrega ?? {}, sent: ["shipped", "delivered"].includes(cycle.status), label: label ?? null,
  };
}

interface QuotedService { id: string | number; name: string; price: string | number; error?: unknown; delivery_time?: number; company?: { name?: string }; packages?: { dimensions?: { height?: unknown; width?: unknown; length?: unknown }; weight?: unknown }[] }

/** Price of each service now, with the box the Melhor Envio builds or the one the team measured. */
async function quote(call: CarrierCall, loaded: Loaded, volume?: Volume) {
  const base = quotePayload(loaded.to.cep ?? "", loaded.items);
  const declared = loaded.items.reduce((sum, item) => sum + item.unitValue * item.quantity, 0);
  const body = volume
    ? { from: base.from, to: base.to, package: { height: volume.altura, width: volume.largura, length: volume.comprimento, weight: volume.peso }, options: { insurance_value: Number(declared.toFixed(2)), receipt: false, own_hand: false } }
    : base;
  const answer = await call<unknown>("POST", "/me/shipment/calculate", body);
  const services = (Array.isArray(answer) ? answer as QuotedService[] : []).filter((service) => !service.error && Number(service.price) > 0 && (service.packages?.length ?? 1) === 1);
  return offeredServices(services, false).map((service) => {
    const box = service.packages?.[0];
    return {
      id: String(service.id), nome: [service.company?.name, service.name].filter(Boolean).join(" "), preco: Number(service.price), dias: Number(service.delivery_time) || null,
      volume: volume ?? {
        altura: Number(box?.dimensions?.height) || 6, largura: Number(box?.dimensions?.width) || 11, comprimento: Number(box?.dimensions?.length) || 16,
        peso: Number(box?.weight) || Number(loaded.items.reduce((sum, item) => sum + item.weightKg * item.quantity, 0).toFixed(3)),
      },
    };
  });
}

function labelStore(supabase: SupabaseClient, { tipo, id }: Target, staff: PdvStaff): LabelStore {
  const column = tipo === "pedido" ? "pedido_id" : "ciclo_id";
  const one = async (query: PromiseLike<{ data: unknown; error: { message: string } | null }>) => (await rows<LabelRecord>(query))[0];
  return {
    async claim(service) {
      const { data, error } = await supabase.from("envios").insert({ [column]: id, status: "comprando", servico: service, criado_por: staff.email || staff.id }).select(LABEL_FIELDS);
      if (!error) return { free: true, record: (data as LabelRecord[])[0] };
      if (error.code !== "23505") throw new Error(error.message);
      const current = await one(supabase.from("envios").select(LABEL_FIELDS).eq(column, id).limit(1));
      if (!current) throw new Error("O registro da etiqueta não foi encontrado.");
      const abandoned = current.status === "comprando" && !current.me_order_id && Date.now() - Date.parse(current.updated_at) > STALE_CLAIM_MS;
      if (current.status !== "falhou" && !abandoned) return { free: false, record: current };
      // The row is taken again only if nobody touched it since it was read.
      const taken = await one(supabase.from("envios").update({
        status: "comprando", servico: service, me_order_id: null, custo: null, etiqueta_url: null, codigo_rastreio: null, erro: null, criado_por: staff.email || staff.id, updated_at: new Date().toISOString(),
      }).eq("id", current.id).eq("updated_at", current.updated_at).select(LABEL_FIELDS));
      return taken ? { free: true, record: taken } : { free: false, record: current };
    },
    async save(labelId: string, patch: LabelPatch) {
      const saved = await one(supabase.from("envios").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", labelId).select(LABEL_FIELDS));
      if (!saved) throw new Error("O registro da etiqueta não foi salvo.");
      return saved;
    },
  };
}

serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método não aceito." }, 405);
  try {
    if (!(await checkRateLimit(callerKey(req, "pdv-loja"), 120, 60))) return json({ error: "Muitas chamadas. Aguarde um minuto." }, 429);
    const staff = await readPdvStaff(req.headers.get("Authorization"));
    if (!staff) return json({ error: "Entre no LR PDV como administrador ou gerente." }, 401);
    const parsed = Input.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Pedido inválido.", campos: parsed.error.flatten().fieldErrors }, 400);
    const input = parsed.data;
    const supabase = adminClient();
    if (input.acao === "listar") return json(await list(supabase));

    const loaded = await load(supabase, input);
    console.log(JSON.stringify({ evento: "pdv-loja", acao: input.acao, tipo: input.tipo, id: input.id, por: staff.id }));

    if (input.acao === "completar") {
      const patch: Record<string, string> = {};
      if (input.cpf) { if (!isValidCpf(input.cpf)) return json({ error: "CPF inválido. Confira os números." }, 400); patch.cpf = onlyDigits(input.cpf); }
      if (input.telefone) { if (!isValidPhone(input.telefone)) return json({ error: "Celular inválido. Use o DDD." }, 400); patch.telefone = onlyDigits(input.telefone); }
      if (Object.keys(patch).length === 0) return json({ error: "Informe o CPF ou o celular." }, 400);
      const record = { ...loaded.address, ...patch };
      const { error } = input.tipo === "pedido"
        ? await supabase.from("pedidos").update({ endereco_entrega: record }).eq("id", input.id)
        : await supabase.from("assinatura_ciclos").update({ endereco_snapshot: record }).eq("id", input.id);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }

    if (input.acao === "postar") {
      if (loaded.sent) return json({ ok: true, avisado: false, jaEnviado: true });
      const code = input.rastreio || loaded.label?.codigo_rastreio;
      if (!code) return json({ error: "Informe o código de rastreio." }, 400);
      const posting = { transportadora: input.transportadora || "Correios", codigo: code, url: trackingUrl(code) };
      const result = input.tipo === "pedido" ? await dispatchOrder(supabase, input.id, posting) : await dispatchCycle(supabase, input.id, posting);
      if (!result.ok) return json({ error: result.error }, result.status);
      if (loaded.label && loaded.label.status === "gerada") await labelStore(supabase, input, staff).save(loaded.label.id, { status: "postada" });
      return json({ ok: true, avisado: result.emailed });
    }

    const token = Deno.env.get("MELHOR_ENVIO_TOKEN");
    if (!token) return json({ error: "O Melhor Envio não está ligado na loja." }, 503);
    const call = carrierClient(token);
    const store = labelStore(supabase, input, staff);

    if (input.acao === "conferir") {
      if (!loaded.label) return json({ error: "Este envio ainda não tem etiqueta." }, 404);
      return json({ ok: true, etiqueta: await checkLabel(call, store, loaded.label) });
    }

    if (loaded.sent) return json({ error: "Este pedido já foi enviado." }, 409);
    const missing = missingForLabel(loaded.to);
    if (missing.length > 0) return json({ error: `Falta ${missing.join(", ")} para a etiqueta.`, falta: missing }, 422);

    const services = await quote(call, loaded, input.volume);
    if (input.acao === "cotar") {
      if (services.length === 0) return json({ error: "Os Correios não deram preço para este pacote. Confira a caixa e o CEP." }, 422);
      return json({ ok: true, servicos: services, escolhido: services.find((service) => service.id === loaded.service)?.id ?? services[0].id });
    }

    const service = services.find((item) => item.id === input.servico);
    if (!service) return json({ error: "Este serviço não atende o pacote agora. Escolha outro." }, 409);
    const { altura, largura, comprimento, peso } = input.volume;
    const label = await buyLabel(call, store, {
      service: input.servico, expectedPrice: input.preco,
      payload: cartPayload({
        service: input.servico, to: loaded.to, items: loaded.items, reference: loaded.reference, invoiceKey: input.nfe,
        parcel: { height: altura, width: largura, length: comprimento, weight: peso },
      }),
    });
    return json({ ok: true, etiqueta: label });
  } catch (error) {
    if (error instanceof LabelRefusal) return json({ error: error.message }, 409);
    if (error instanceof NotFound) return json({ error: error.message }, 404);
    if (error instanceof CarrierError) return json({ error: error.message }, 502);
    console.error("[pdv-loja] erro", error);
    return json({ error: "Algo deu errado na loja. Tente de novo em instantes." }, 500);
  }
});
