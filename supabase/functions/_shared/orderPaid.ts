/**
 * What happens when the money of an order arrives, in one place: the webhook, the page that waits for the Pix and the daily check all call it.
 * Only one of them wins: the change of status is the lock, so the stock goes down once and the e-mails leave once.
 */

/** An order may be paid while it waits, or after the store gave up on it (a Pix paid in its last second). */
const PAYABLE = ["pendente", "cancelado"];

// deno-lint-ignore no-explicit-any -- WHY: the callers use two versions of the client; only from() and functions.invoke() matter here.
type Admin = any;

export interface PaidOrder {
  orderId: string;
  paymentIntent: string | null;
  /** E-mail typed at the payment page, for an order without one. */
  payerEmail?: string | null;
  ownerEmail: string;
}

/** @returns true only for the call that marked the order; false when it was already paid or does not exist. */
export async function markOrderPaid(admin: Admin, { orderId, paymentIntent, payerEmail, ownerEmail }: PaidOrder): Promise<boolean> {
  const { data: changed, error } = await admin.from("pedidos")
    .update({ status: "pago", ...(paymentIntent ? { stripe_payment_intent: paymentIntent } : {}) })
    .eq("id", orderId).in("status", PAYABLE).select("id");
  if (error) throw error;
  if (!changed?.length) {
    console.log(`[pedido] ${orderId} já processado ou inexistente`);
    return false;
  }
  console.log(`[pedido] ${orderId} pago`);
  await takeFromStock(admin, orderId);
  await tellEveryone(admin, orderId, payerEmail ?? null, ownerEmail);
  return true;
}

async function takeFromStock(admin: Admin, orderId: string): Promise<void> {
  const { data: items } = await admin.from("itens_pedido").select("produto_id, variante_id, quantidade").eq("pedido_id", orderId);
  for (const item of items ?? []) {
    if (item.variante_id) await lower(admin, "variantes", item.variante_id, item.quantidade);
    await lower(admin, "produtos", item.produto_id, item.quantidade);
  }
}

async function lower(admin: Admin, table: "produtos" | "variantes", id: string, amount: number): Promise<void> {
  const { data: row } = await admin.from(table).select("estoque").eq("id", id).maybeSingle();
  if (row) await admin.from(table).update({ estoque: Math.max(0, row.estoque - amount) }).eq("id", id);
}

/** The order is already paid: an e-mail that fails is written in the log and never undoes it. */
async function tellEveryone(admin: Admin, orderId: string, payerEmail: string | null, ownerEmail: string): Promise<void> {
  const { data: order } = await admin.from("pedidos").select("*, itens_pedido(count)").eq("id", orderId).single();
  if (!order) return;
  const email = order.email_visitante || payerEmail;
  const facts = {
    orderId,
    total: Number(order.total).toFixed(2).replace(".", ","),
    paymentMethod: order.metodo_pagamento === "pix" ? "Pix" : "Cartão",
    itemCount: order.itens_pedido?.[0]?.count || 0,
  };
  const send = async (type: string, to: string, data: Record<string, unknown>) => {
    try { await admin.functions.invoke("send-email", { body: { type, to, data } }); }
    catch (cause) { console.error(`[pedido] e-mail ${type}`, cause instanceof Error ? cause.message : cause); }
  };
  if (email) await send("order_confirmation", email, facts);
  await send("admin_new_order", ownerEmail, { ...facts, customerEmail: email || "—", customerName: order.nome_cliente || order.nome_visitante || "" });
}
