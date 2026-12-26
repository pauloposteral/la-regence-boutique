// The store by WhatsApp: what Paulo asks the Tião in his own private chat. The Tião checks that the message is his (key of
// the owner) and calls from the PC of the store, with its own user of the LR PDV; see _shared/pdvStaff.ts. No CORS header on
// purpose: no page talks to this function.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { z } from "npm:zod@3.23.8";
import { CLUB_CHECKOUT, CLUB_PRICES } from "../_shared/clubPrices.ts";
import { adminClient } from "../_shared/notify.ts";
import {
  Refusal, TABLE_OF, couponRow, diff, doubts, findRow, nameOf, noticeRow, readPatch, undoPatch, variantsToFollow, type Patch, type Row, type Target,
} from "../_shared/ownerStore.ts";
import { readPdvStaff, type PdvStaff } from "../_shared/pdvStaff.ts";
import { DEFAULT_INPUTS, checkInputs, packCost, priceFor, pricingTable, shippingFor, type PricedPlan, type PricingInputs } from "../_shared/pricing.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";

/** User of the Tião in the LR PDV. WHY pinned: a manager of the shop dispatches orders, but does not change prices here. */
const TIAO_USER = "cb84f275-c085-407d-8c83-3bca570f1a74";
const DID = "tiao", UNDID = "tiao_desfez";
const COLUMNS = {
  produtos: "id, nome, slug, preco, preco_promocional, ativo, destaque, estoque, descricao, notas_sensoriais, sca_score, peso_padrao, updated_at",
  cupons: "id, codigo, tipo, desconto_percentual, desconto_valor, valor_minimo, usos_restantes, valido_ate, ativo",
  banners: "id, titulo, subtitulo, link, imagem_url, ativo, ordem",
} as const;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const target = z.enum(["produto", "cupom", "aviso"]);
/** One order, one key: the same message never changes the store twice. */
const pedido = z.string().regex(/^[\w-]{16,80}$/);
const custos = z.object({ greenBag: z.number(), roastLoss: z.number(), pack: z.number(), box: z.number(), tax: z.number() }).partial().optional();
const Input = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("ver") }),
  z.object({ acao: z.literal("precos"), custos, sobra: z.number().min(5).max(60).optional() }),
  z.object({ acao: z.literal("mudar"), alvo: target, qual: z.string().min(1).max(120), campos: z.record(z.unknown()), confirmado: z.boolean().optional(), custos, pedido }),
  z.object({ acao: z.literal("criar"), alvo: z.enum(["cupom", "aviso"]), campos: z.record(z.unknown()), pedido }),
  z.object({ acao: z.literal("desfazer"), mudanca: z.string().uuid().optional(), pedido }),
  z.object({ acao: z.literal("historico") }),
]);

const money = (value: number) => `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

function inputsOf(changed: Partial<PricingInputs> | undefined): PricingInputs {
  const inputs = { ...DEFAULT_INPUTS, ...changed };
  const problem = checkInputs(inputs);
  if (problem) throw new Refusal(problem);
  return inputs;
}

const PACKS_OF: Readonly<Record<string, number>> = { mensal: 1, trimestral: 2, semestral: 3 };
const packsText = (packs: number) => `${packs} ${packs === 1 ? "pacote" : "pacotes"}`;

/** Prices of the club as Stripe charges a new member today. */
async function clubPlans(): Promise<PricedPlan[]> {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) throw new Error("STRIPE_SECRET_KEY ausente");
  return await Promise.all(Object.entries(CLUB_CHECKOUT).map(async ([plan, { priceId }]) => {
    const answer = await fetch(`https://api.stripe.com/v1/prices/${priceId}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8_000) });
    if (!answer.ok) throw new Error(`Stripe respondeu ${answer.status} ao preço do Clube`);
    const packs = PACKS_OF[plan];
    return { nome: `Clube, ${packsText(packs)}`, packs, price: Number((await answer.json()).unit_amount) / 100 };
  }));
}

async function see(supabase: SupabaseClient) {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [products, coupons, notices, orders, members, readers] = await Promise.all([
    rows<Row>(supabase.from("produtos").select(COLUMNS.produtos).order("nome")),
    rows<Row>(supabase.from("cupons").select(COLUMNS.cupons).order("codigo")),
    rows<Row>(supabase.from("banners").select(COLUMNS.banners).eq("ativo", true).order("ordem")),
    rows<{ status: string; total: number | string }>(supabase.from("pedidos").select("status, total").gte("created_at", since)),
    rows<{ tipo: string }>(supabase.from("assinaturas").select("tipo").eq("status", "ativa").in("stripe_price_id", Object.keys(CLUB_PRICES))),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("confirmed", true).is("unsubscribed_at", null),
  ]);
  const paid = orders.filter((order) => !["pendente", "cancelado", "reembolsado"].includes(order.status));
  const waiting = paid.filter((order) => !["enviado", "saiu_para_entrega", "entregue"].includes(order.status)).length;
  const on = products.filter((product) => product.ativo), off = products.filter((product) => !product.ativo);
  const plans = Object.entries(PACKS_OF).map(([tipo, packs]) => [packs, members.filter((member) => member.tipo === tipo).length]).filter(([, people]) => people > 0);
  return {
    texto: [
      "À venda na loja:",
      ...on.map((product) => `• ${product.nome}: ${money(Number(product.preco_promocional ?? product.preco))}${product.preco_promocional ? ` (oferta, era ${money(Number(product.preco))})` : ""}, estoque ${product.estoque}`),
      `Fora da loja: ${off.map((product) => product.nome).join("; ") || "nenhum"}.`,
      `Clube: ${members.length === 0 ? "ninguém ativo" : plans.map(([packs, people]) => `${people} em ${packsText(packs)}`).join(", ")}.`,
      `Pedidos pagos em 30 dias: ${paid.length}, ${money(paid.reduce((sum, order) => sum + Number(order.total), 0))}. Para despachar: ${waiting}.`,
      `Cupons ligados: ${coupons.filter((coupon) => coupon.ativo).map((coupon) => `${coupon.codigo} (${coupon.desconto_percentual ? `${coupon.desconto_percentual}%` : coupon.tipo === "frete_gratis" ? "frete grátis" : money(Number(coupon.desconto_valor))})`).join(", ") || "nenhum"}.`,
      `Avisos ligados: ${notices.map((notice) => notice.titulo).join("; ") || "nenhum"}.`,
      `Lista de e-mail: ${readers.count ?? 0} confirmados.`,
    ].join("\n"),
  };
}

async function prices(supabase: SupabaseClient, changed: Partial<PricingInputs> | undefined, margin = 30) {
  const inputs = inputsOf(changed);
  const coffees = (await rows<Row>(supabase.from("produtos").select(COLUMNS.produtos).eq("ativo", true).gt("peso_padrao", 0).order("nome")))
    .map((product) => ({ nome: String(product.nome), price: Number(product.preco_promocional ?? product.preco), grams: Number(product.peso_padrao) }));
  const plans = await clubPlans();
  const { loose, club } = pricingTable(coffees, plans, inputs);
  const wanted = [
    ...coffees.map((coffee) => priceFor(margin, { goods: packCost(coffee.grams, inputs), payment: "card", shipping: shippingFor(coffee.grams, "near"), shippingOnTop: true }, inputs)),
    ...plans.map((plan) => priceFor(margin, { goods: plan.packs * packCost(250, inputs), payment: "club", shipping: shippingFor(plan.packs * 250, "near"), shippingOnTop: false }, inputs)),
  ];
  return {
    texto: [
      `Contas com a saca a ${money(inputs.greenBag)}, perda de ${inputs.roastLoss}%, embalagem ${money(inputs.pack)}, caixa ${money(inputs.box)} e imposto de ${inputs.tax}%.`,
      ...[...loose, ...club].map((line, index) => `• ${line.nome}: ${money(line.price)}. Sobra ${money(line.near.left)} em São Paulo (${Math.round(line.near.margin)}%) e ${money(line.far.left)} em outras capitais (${Math.round(line.far.margin)}%). Para sobrar ${margin}%: ${wanted[index] === null ? "não fecha" : money(wanted[index]!)}.`),
      "Ainda sem gás, equipe e aluguel. No Pix sobra menos, por causa dos 10%.",
    ].join("\n"),
    custos: inputs, avulso: loose, clube: club,
  };
}

interface LogRow { id: string; action: string; table_name: string; record_id: string | null; created_at: string; before: { campos?: Patch; variantes?: string[]; criado?: boolean } | null; after: { campos?: Patch; nome?: string; linhas?: string[]; mudanca?: string } | null }

async function record(supabase: SupabaseClient, action: string, table: string, id: string, before: LogRow["before"], after: LogRow["after"]): Promise<string | null> {
  const { data, error } = await supabase.from("admin_audit_log").insert({ action, table_name: table, record_id: id, before, after }).select("id").single();
  // WHY not thrown: the change is already in the store; hiding it from the owner would be worse than an undo that is missing.
  if (error) console.error("[loja-dono] a mudança ficou sem registro", table, id, error.message);
  return data?.id ?? null;
}

/** Writes only on the row that was read: if somebody saved in between, nothing changes. */
async function write(supabase: SupabaseClient, alvo: Target, row: Row, patch: Patch) {
  const query = supabase.from(TABLE_OF[alvo]).update(patch).eq("id", row.id);
  const guarded = alvo === "produto" ? query.eq("updated_at", row.updated_at as string) : query;
  const written = await rows<{ id: string }>(guarded.select("id"));
  if (written.length !== 1) throw new Refusal("Alguém mudou isso agora mesmo. Nada foi gravado; peça de novo.", "mudou");
}

async function setVariants(supabase: SupabaseClient, ids: string[], preco: unknown) {
  if (ids.length > 0) await rows(supabase.from("variantes").update({ preco }).in("id", ids).select("id"));
}

/** The coffee and the grinds that follow its price, together: if the second fails, the first goes back. */
async function apply(supabase: SupabaseClient, alvo: Target, row: Row, patch: Patch, variants: string[]) {
  await write(supabase, alvo, row, patch);
  if (!("preco" in patch)) return;
  try { await setVariants(supabase, variants, patch.preco); }
  catch (error) {
    const back = Object.fromEntries(Object.keys(patch).map((column) => [column, row[column] ?? null]));
    await rows(supabase.from(TABLE_OF[alvo]).update(back).eq("id", row.id).select("id"));
    throw error;
  }
}

const all = (supabase: SupabaseClient, alvo: Target) => rows<Row>(supabase.from(TABLE_OF[alvo]).select(COLUMNS[TABLE_OF[alvo]]).limit(500));

async function change(supabase: SupabaseClient, input: Extract<z.infer<typeof Input>, { acao: "mudar" }>) {
  const { alvo } = input;
  const patch = readPatch(alvo, input.campos);
  const row = findRow(alvo, await all(supabase, alvo), input.qual);
  const { before, after, lines } = diff(alvo, row, patch);
  if (lines.length === 0) return { texto: `${nameOf(alvo, row)} já estava assim. Nada mudou.`, mudou: false };
  const why = alvo === "produto" ? doubts(row, after, inputsOf(input.custos)) : [];
  if (why.length > 0 && !input.confirmado) throw new Refusal(`${nameOf(alvo, row)}: ${why.join(" e ")}. Se é isso mesmo, mande o mesmo valor de novo.`, "confirmar");
  const variantes = alvo === "produto" && "preco" in after
    ? variantsToFollow(await rows<{ id: string; preco: unknown }>(supabase.from("variantes").select("id, preco").eq("produto_id", row.id)), row.preco) : [];
  await apply(supabase, alvo, row, after, variantes);
  const mudanca = await record(supabase, DID, TABLE_OF[alvo], row.id, { campos: before, variantes }, { campos: after, nome: nameOf(alvo, row), linhas: lines });
  return { texto: `Feito em ${nameOf(alvo, row)}: ${lines.join("; ")}. Já vale na loja.${mudanca ? " Para voltar, é só dizer “desfaz”." : " Não consegui guardar o registro para desfazer."}`, mudou: true, mudanca };
}

async function create(supabase: SupabaseClient, { alvo, campos }: Extract<z.infer<typeof Input>, { acao: "criar" }>) {
  const row = alvo === "cupom" ? couponRow(campos as unknown as Parameters<typeof couponRow>[0]) : noticeRow(campos);
  const { data, error } = await supabase.from(TABLE_OF[alvo]).insert(row).select("id").single();
  if (error?.code === "23505") throw new Refusal(`O cupom ${row.codigo} já existe. Peça para mudar o que já existe.`);
  if (error) throw new Error(error.message);
  const nome = String(row.codigo ?? row.titulo);
  const mudanca = await record(supabase, DID, TABLE_OF[alvo], data.id, { criado: true }, { campos: { ativo: true }, nome, linhas: [`${alvo} novo`] });
  return { texto: `${alvo === "cupom" ? "Cupom" : "Aviso"} ${nome} criado e ligado. Já vale na loja.`, mudou: true, mudanca };
}

const history = (supabase: SupabaseClient) => rows<LogRow>(supabase.from("admin_audit_log").select("id, action, table_name, record_id, created_at, before, after").in("action", [DID, UNDID]).order("created_at", { ascending: false }).limit(60));
const targetOf = (table: string) => (Object.keys(TABLE_OF) as Target[]).find((key) => TABLE_OF[key] === table);

async function undo(supabase: SupabaseClient, wanted: string | undefined) {
  const log = await history(supabase);
  const undone = new Set(log.filter((row) => row.action === UNDID).map((row) => row.after?.mudanca));
  const last = log.find((row) => row.action === DID && !undone.has(row.id) && (!wanted || row.id === wanted));
  const alvo = last && targetOf(last.table_name);
  if (!last || !alvo || !last.record_id) throw new Refusal("Não achei mudança para desfazer.", "nao_achei");
  const row = (await all(supabase, alvo)).find((item) => item.id === last.record_id);
  if (!row) throw new Refusal(`${last.after?.nome ?? "Isso"} não existe mais.`, "nao_achei");
  // What the Tião created is turned off, never deleted: an order may already have used the coupon.
  const back = last.before?.criado ? { ativo: false } : undoPatch(alvo, row, { before: last.before?.campos ?? {}, after: last.after?.campos ?? {} });
  await apply(supabase, alvo, row, back, last.before?.variantes ?? []);
  await record(supabase, UNDID, last.table_name, row.id, { campos: last.after?.campos }, { campos: back, nome: nameOf(alvo, row), mudanca: last.id });
  return { texto: `Desfeito em ${nameOf(alvo, row)}: ${last.before?.criado ? "ficou desligado" : `não vale mais “${(last.after?.linhas ?? []).join("; ")}”`}.`, mudou: true };
}

async function told(supabase: SupabaseClient) {
  const log = await history(supabase);
  const undone = new Set(log.filter((row) => row.action === UNDID).map((row) => row.after?.mudanca));
  const lines = log.filter((row) => row.action === DID).slice(0, 10).map((row) => `• ${day(row.created_at)}, ${row.after?.nome}: ${(row.after?.linhas ?? []).join("; ")}${undone.has(row.id) ? " (desfeito)" : ""}`);
  return { texto: lines.length > 0 ? `Últimas mudanças pelo Tião:\n${lines.join("\n")}` : "Ainda não mudei nada na loja." };
}

/** The first who brings the key goes on. A failure gives the key back, so that the same order can be tried again. */
async function once<T>(supabase: SupabaseClient, key: string, run: () => Promise<T>): Promise<T> {
  const event_id = `loja-dono:${key}`;
  const { error } = await supabase.from("webhook_events").insert({ event_id, provider: "loja-dono", event_type: "pedido" });
  if (error?.code === "23505") throw new Refusal("Já fiz isso com esta mesma mensagem. Não repeti.", "mudou");
  if (error) throw new Error(error.message);
  try { return await run(); }
  catch (failure) {
    await supabase.from("webhook_events").delete().eq("event_id", event_id);
    throw failure;
  }
}

function run(supabase: SupabaseClient, input: z.infer<typeof Input>) {
  switch (input.acao) {
    case "ver": return see(supabase);
    case "precos": return prices(supabase, input.custos, input.sobra);
    case "historico": return told(supabase);
    case "mudar": return once(supabase, input.pedido, () => change(supabase, input));
    case "criar": return once(supabase, input.pedido, () => create(supabase, input));
    case "desfazer": return once(supabase, input.pedido, () => undo(supabase, input.mudanca));
  }
}

const mayAsk = (staff: PdvStaff | null) => staff !== null && (staff.role === "admin" || staff.id === TIAO_USER);

serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, erro: "Use POST." }, 405);
  const staff = await readPdvStaff(req.headers.get("authorization"));
  if (!mayAsk(staff)) return json({ ok: false, erro: "Só o dono muda a loja por aqui." }, 401);
  if (!(await checkRateLimit(`loja-dono:${staff!.id}`, 60, 600))) return json({ ok: false, erro: "Muitos pedidos seguidos. Espere alguns minutos." }, 429);
  const parsed = Input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, erro: "Pedido incompleto.", campos: parsed.error.issues.map((issue) => `${issue.path.join(".") || "pedido"}: ${issue.message}`) }, 400);
  try {
    const answer = await run(adminClient(), parsed.data);
    console.log("[loja-dono]", parsed.data.acao, "mudou" in answer ? answer.mudou : "leitura");
    return json({ ok: true, ...answer });
  } catch (error) {
    if (error instanceof Refusal) return json({ ok: false, tipo: error.kind, erro: error.message }, error.kind === "confirmar" || error.kind === "mudou" ? 409 : 422);
    console.error("[loja-dono]", parsed.data.acao, error);
    return json({ ok: false, erro: "A loja não respondeu como devia. Confira antes de pedir de novo." }, 500);
  }
});
