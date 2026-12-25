/**
 * Buying a label spends the balance of the Melhor Envio, so every step is written down before the next one:
 * two clicks never pay twice, and a lost answer is checked there instead of being tried again.
 */
import { CarrierError, type CarrierCall } from "./melhorEnvio.ts";

export type LabelStatus = "comprando" | "pagando" | "conferir" | "paga" | "gerada" | "postada" | "falhou";

export interface LabelRecord {
  id: string;
  status: LabelStatus;
  me_order_id: string | null;
  servico: string | null;
  custo: number | null;
  etiqueta_url: string | null;
  codigo_rastreio: string | null;
  erro: string | null;
  updated_at: string;
}
export type LabelPatch = Partial<Omit<LabelRecord, "id" | "updated_at">>;

export interface LabelStore {
  /** Reserves the parcel for this purchase; `free: false` when it already has a label or another one is being bought. */
  claim(service: string): Promise<{ free: boolean; record: LabelRecord }>;
  save(id: string, patch: LabelPatch): Promise<LabelRecord>;
}

/** A refusal the team can act on; the message goes to the screen. */
export class LabelRefusal extends Error {}

const PRICE_TOLERANCE = 0.01;
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Erro inesperado.");
const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function leaveCart(call: CarrierCall, orderId: string): Promise<void> {
  // An unpaid row in the cart costs nothing; failing to remove it only leaves it there.
  try { await call("DELETE", `/me/cart/${orderId}`); } catch (error) { console.warn("[etiqueta] item ficou no carrinho", messageOf(error)); }
}

/** Generates and prints a label that is already paid. It can run again: it never pays. */
export async function finishLabel(call: CarrierCall, store: LabelStore, record: LabelRecord): Promise<LabelRecord> {
  const orders = [record.me_order_id];
  try {
    if (record.etiqueta_url === null) {
      await call("POST", "/me/shipment/generate", { orders });
      const print = await call<{ url?: unknown }>("POST", "/me/shipment/print", { mode: "public", orders });
      if (typeof print?.url !== "string" || !print.url.startsWith("https://")) throw new Error("A etiqueta foi paga, mas o link de impressão não veio.");
      record = await store.save(record.id, { status: "gerada", etiqueta_url: print.url, erro: null });
    }
    const tracking = await call<Record<string, { tracking?: unknown; melhorenvio_tracking?: unknown }>>("POST", "/me/shipment/tracking", { orders });
    const row = tracking?.[record.me_order_id ?? ""];
    const code = [row?.tracking, row?.melhorenvio_tracking].find((value) => typeof value === "string" && value);
    if (typeof code === "string" && code !== record.codigo_rastreio) record = await store.save(record.id, { codigo_rastreio: code });
    return record;
  } catch (error) {
    // Paid is paid: the label stays with its status and the team tries only this part again.
    return await store.save(record.id, { erro: messageOf(error) });
  }
}

/** @param expectedPrice what the screen showed when the person confirmed; a higher price is never paid. */
export async function buyLabel(call: CarrierCall, store: LabelStore, input: { service: string; payload: unknown; expectedPrice: number }): Promise<LabelRecord> {
  const claim = await store.claim(input.service);
  if (!claim.free) throw new LabelRefusal("Este envio já tem etiqueta ou está sendo comprado agora. Atualize a tela.");
  const { id } = claim.record;

  let cart: { id?: unknown; price?: unknown };
  try {
    cart = await call("POST", "/me/cart", input.payload);
  } catch (error) {
    await store.save(id, { status: "falhou", erro: messageOf(error) });
    throw new LabelRefusal(messageOf(error));
  }
  const orderId = typeof cart?.id === "string" ? cart.id : null;
  const price = Number(cart?.price);
  if (!orderId || !Number.isFinite(price) || price <= 0) {
    if (orderId) await leaveCart(call, orderId);
    await store.save(id, { status: "falhou", erro: "O Melhor Envio não informou o preço da etiqueta." });
    throw new LabelRefusal("O Melhor Envio não informou o preço da etiqueta. Nada foi pago.");
  }
  if (price > input.expectedPrice + PRICE_TOLERANCE) {
    await leaveCart(call, orderId);
    await store.save(id, { status: "falhou", erro: `O preço mudou para ${brl(price)}.` });
    throw new LabelRefusal(`O preço mudou para ${brl(price)}. Nada foi pago. Confira e confirme de novo.`);
  }

  // Written before paying: if the answer is lost, this id says what to check.
  await store.save(id, { status: "pagando", me_order_id: orderId, custo: price });
  try {
    await call("POST", "/me/shipment/checkout", { orders: [orderId] });
  } catch (error) {
    if (error instanceof CarrierError && error.definite) {
      await leaveCart(call, orderId);
      await store.save(id, { status: "falhou", erro: error.message });
      throw new LabelRefusal(`${error.message} Nada foi pago.`);
    }
    return await store.save(id, { status: "conferir", erro: "O pagamento da etiqueta não teve resposta. Toque em Conferir." });
  }
  return await finishLabel(call, store, await store.save(id, { status: "paga", erro: null }));
}

/** Asks the Melhor Envio what happened with a label and goes on from there, without paying. */
export async function checkLabel(call: CarrierCall, store: LabelStore, record: LabelRecord): Promise<LabelRecord> {
  if (!record.me_order_id) return record;
  if (record.status === "pagando" || record.status === "conferir") {
    const order = await call<{ paid_at?: unknown }>("GET", `/me/orders/${record.me_order_id}`);
    if (!order?.paid_at) {
      await leaveCart(call, record.me_order_id);
      return await store.save(record.id, { status: "falhou", erro: "A etiqueta não chegou a ser paga. Pode comprar de novo." });
    }
    record = await store.save(record.id, { status: "paga", erro: null });
  }
  return record.status === "paga" || record.status === "gerada" ? await finishLabel(call, store, record) : record;
}
