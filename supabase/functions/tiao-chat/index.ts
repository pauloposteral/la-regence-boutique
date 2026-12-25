// Conversation with the Tião, mascot of the store. He answers with the live catalogue, quotes the delivery and
// shows cards; buying is always a tap of the customer. Nothing the customer writes is stored here.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { adminClient } from "../_shared/notify.ts";
import { callerKey, checkRateLimit } from "../_shared/rateLimit.ts";
import {
  cardOf, cleanAnswer, cleanMessages, onlyRealPrices, readToolCalls, systemPrompt, toolsFor,
  type CatalogItem, type ShippingOption, type TiaoCard, type ToolCall,
} from "../_shared/tiaoChat.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
/** The second one answers when the first is retired or refused by the gateway. */
const MODELS = ["google/gemini-3.8-flash", "google/gemini-3.7-flash"];
const MODEL_TIMEOUT_MS = 20_000;
const MAX_ROUNDS = 3;
const PER_PERSON = { max: 25, seconds: 600 };
/** Ceiling of the AI cost: past it, the Tião goes back to the fixed questions until the next day. */
const PER_DAY = { max: 500, seconds: 86_400 };
const FALLBACK_FREE = { brazil: 150, saoPaulo: 100 };

interface ProductRow {
  slug: string; nome: string; preco: number | string; preco_promocional: number | string | null; peso_padrao: number | null; notas_sensoriais: string[] | null;
  descricao: string | null; tipo_torra: string | null; variantes: { moagem: string; ativo: boolean; estoque: number }[] | null;
}
interface QuoteRow { company?: string; name?: string; price?: number | string; delivery_time?: number | null }

async function readCatalog(): Promise<CatalogItem[]> {
  const { data, error } = await adminClient().from("produtos")
    .select("slug, nome, preco, preco_promocional, peso_padrao, notas_sensoriais, descricao, tipo_torra, variantes(moagem, ativo, estoque)").eq("ativo", true).gt("estoque", 0).limit(20);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as ProductRow[]).map((row) => ({
    slug: row.slug, nome: row.nome, preco: Number(row.preco_promocional ?? row.preco), gramas: Number(row.peso_padrao) || null, notas: row.notas_sensoriais ?? [], descricao: row.descricao ?? "",
    torra: row.tipo_torra ? String(row.tipo_torra).replace("_", " ") : null,
    moagens: [...new Set((row.variantes ?? []).filter((variant) => variant.ativo && variant.estoque > 0).map((variant) => variant.moagem))],
  }));
}

async function readFreeShipping() {
  const { data } = await adminClient().from("regras_frete_gratis").select("uf, valor_minimo").eq("ativa", true);
  const least = (uf: string | null) => Math.min(...(data ?? []).filter((rule) => rule.uf === uf).map((rule) => Number(rule.valor_minimo)));
  const brazil = least(null);
  const saoPaulo = least("SP");
  return { brazil: Number.isFinite(brazil) ? brazil : FALLBACK_FREE.brazil, saoPaulo: Number.isFinite(saoPaulo) ? saoPaulo : FALLBACK_FREE.saoPaulo };
}

async function quoteShipping(call: ToolCall, catalog: CatalogItem[]): Promise<{ cep: string; opcoes: ShippingOption[] } | null> {
  const cep = typeof call.args.cep === "string" ? call.args.cep.replace(/\D/g, "") : "";
  if (cep.length !== 8) return null;
  const item = catalog.find((entry) => entry.slug === call.args.slug) ?? catalog[0];
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/calcular-frete`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ cep_destino: cep, estado: cep < "20000000" ? "SP" : undefined, peso_kg: (item?.gramas ?? 250) / 1000, valor_declarado: item?.preco ?? 50, subtotal: item?.preco ?? 50, quantidade: 1 }),
  });
  if (!response.ok) return null;
  const body = await response.json();
  const opcoes = ((body?.options ?? []) as QuoteRow[]).map((option) => ({
    nome: [option.company, option.name].filter(Boolean).join(" "), preco: Number(option.price), prazo: option.delivery_time ? `${option.delivery_time} dias úteis` : "prazo no checkout",
  }));
  return opcoes.length > 0 ? { cep, opcoes } : null;
}

type ModelMessage = Record<string, unknown>;

async function askModel(key: string, messages: ModelMessage[], tools: unknown[]) {
  for (const model of MODELS) {
    const response = await fetch(GATEWAY, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
      body: JSON.stringify({ model, messages, tools, max_tokens: 1200 }),
    });
    if (response.ok) return (await response.json())?.choices?.[0]?.message as { content?: unknown; tool_calls?: unknown } | undefined;
    const reason = (await response.text()).slice(0, 300);
    console.error("[tiao-chat] modelo recusou", { model, status: response.status, reason });
    if (response.status !== 400 && response.status !== 404) break;
  }
  return undefined;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não aceito." }, 405);
  try {
    if (!(await checkRateLimit(callerKey(req, "tiao-chat"), PER_PERSON.max, PER_PERSON.seconds))) return json({ error: "muitas_mensagens" }, 429);
    const body = await req.json().catch(() => null);
    const history = cleanMessages(body?.messages);
    if (history.length === 0) return json({ error: "mensagem_vazia" }, 400);
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key || !(await checkRateLimit("tiao-chat:dia", PER_DAY.max, PER_DAY.seconds))) return json({ error: "indisponivel" }, 503);

    const [catalog, freeShipping] = await Promise.all([readCatalog(), readFreeShipping()]);
    const tools = toolsFor(catalog);
    const messages: ModelMessage[] = [{ role: "system", content: systemPrompt(catalog, freeShipping) }, ...history];
    const cards: TiaoCard[] = [];
    let shipping: ShippingOption[] = [];
    let answer = "";

    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const message = await askModel(key, messages, tools);
      if (!message) return json({ error: "indisponivel" }, 503);
      answer = cleanAnswer(message.content) || answer;
      const calls = readToolCalls(message.tool_calls);
      if (calls.length === 0) break;

      messages.push({ role: "assistant", content: message.content ?? "", tool_calls: message.tool_calls });
      let needsAnswer = !answer;
      for (const call of calls) {
        let result = "cartão mostrado";
        if (call.name === "cotar_frete") {
          const quote = await quoteShipping(call, catalog).catch((error) => { console.error("[tiao-chat] frete", error instanceof Error ? error.message : error); return null; });
          needsAnswer = true;
          if (quote) {
            shipping = [...shipping, ...quote.opcoes];
            cards.push({ tipo: "frete", ...quote });
            result = JSON.stringify(quote.opcoes);
          } else result = "não deu para cotar; peça para conferir o CEP";
        } else {
          const card = cardOf(call, catalog);
          if (card && !cards.some((shown) => JSON.stringify(shown) === JSON.stringify(card))) cards.push(card);
          if (!card) result = "opção inexistente; use só o que está na lista";
        }
        messages.push({ role: "tool", tool_call_id: call.id, content: result });
      }
      if (!needsAnswer) break;
    }

    if (!answer || !onlyRealPrices(answer, catalog, freeShipping, shipping)) {
      if (answer) console.warn("[tiao-chat] resposta com preço fora do catálogo foi trocada");
      answer = cards.length > 0 ? "Olha o que eu separei para você. O preço certo está no cartão." : "Essa eu prefiro confirmar com a equipe. Quer falar com eles no WhatsApp?";
      if (cards.length === 0) cards.push({ tipo: "equipe" });
    }
    return json({ texto: answer, cartoes: cards.slice(0, 3) });
  } catch (error) {
    console.error("[tiao-chat] erro", error instanceof Error ? error.message : error);
    return json({ error: "indisponivel" }, 503);
  }
});
