/**
 * What happens when the money of an order arrives, in one place: the webhook, the page that waits for the Pix and the daily check all call it.
 * Only one of them wins: the change of status is the lock, so the stock goes down once and the e-mails leave once.
 */

/** An order may be paid while it waits, or after the store gave up on it (a Pix paid in its last second). */
const PAYABLE = ["pendente", "cancelado"];

/** The browser tests and the Deno callers use different Supabase clients. */
interface Admin {
  from(name: string): unknown;
  auth?: { admin: { getUserById(id: string): PromiseLike<{ data: { user: { email?: string } | null } }> } };
  functions: {
    invoke(name: string, options: { body: { type: string; to: string; data: Record<string, unknown> } }):
      PromiseLike<{ data: { success?: boolean; error?: unknown } | null; error: unknown }>;
  };
}

type Result<T> = { data: T | null; error?: unknown };
interface Query<T> extends PromiseLike<Result<T[]>> {
  update(patch: Record<string, unknown>): Query<T>;
  select(columns: string): Query<T>;
  eq(column: string, value: string): Query<T>;
  in(column: string, values: string[]): Query<T>;
  single(): PromiseLike<Result<T>>;
  maybeSingle(): PromiseLike<Result<T>>;
}

function table<T>(admin: Admin, name: string): Query<T> {
  return admin.from(name) as Query<T>;
}

export interface PaidOrder {
  orderId: string;
  paymentIntent: string | null;
  /** E-mail typed at the payment page, for an order without one. */
  payerEmail?: string | null;
  ownerEmail: string;
}

/** @returns true only for the call that marked the order; false when it was already paid or does not exist. */
export async function markOrderPaid(admin: Admin, { orderId, paymentIntent, payerEmail, ownerEmail }: PaidOrder): Promise<boolean> {
  const { data: changed, error } = await table<{ id: string }>(admin, "pedidos")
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
  const { data: items } = await table<{ produto_id: string; variante_id: string | null; quantidade: number }>(admin, "itens_pedido").select("produto_id, variante_id, quantidade").eq("pedido_id", orderId);
  for (const item of items ?? []) {
    if (item.variante_id) await lower(admin, "variantes", item.variante_id, item.quantidade);
    await lower(admin, "produtos", item.produto_id, item.quantidade);
  }
}

async function lower(admin: Admin, name: "produtos" | "variantes", id: string, amount: number): Promise<void> {
  const { data: row } = await table<{ estoque: number }>(admin, name).select("estoque").eq("id", id).maybeSingle();
  if (row) await table<{ estoque: number }>(admin, name).update({ estoque: Math.max(0, row.estoque - amount) }).eq("id", id);
}

interface OrderLine {
  quantidade: number;
  produtos?: { nome: string } | null;
  variantes?: { moagem: string | null } | null;
}

interface Contact {
  destinatario?: string;
  telefone?: string;
  email?: string;
}

function contactOf(raw: unknown): Contact {
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); }
    catch { return {}; }
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const record = raw as Record<string, unknown>;
  const field = (key: string) => typeof record[key] === "string" ? record[key].trim() : "";
  return { destinatario: field("destinatario"), telefone: field("telefone"), email: field("email") };
}

interface NotificationOrder {
  order_number?: number | null;
  itens_pedido?: OrderLine[];
  total: number | string;
  metodo_pagamento: string;
  user_id?: string | null;
  email_visitante?: string | null;
  presente?: boolean;
  endereco_entrega?: unknown;
}

function mailbox(value: unknown): string {
  if (typeof value !== "string") return "";
  const email = value.trim();
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ? email : "";
}

/** Match order-track: a guest's email or the signed-in buyer. Never fall back to a gift recipient. */
async function buyerEmail(admin: Admin, order: NotificationOrder, contact: Contact, payerEmail: string | null): Promise<string> {
  const guest = mailbox(order.email_visitante);
  if (guest) return guest;
  if (order.user_id && admin.auth) {
    try {
      const { data } = await admin.auth.admin.getUserById(order.user_id);
      const email = mailbox(data?.user?.email);
      if (email) return email;
    } catch {
      console.warn("[pedido] Conta indisponível para confirmação");
    }
  }
  const checkout = mailbox(contact.email);
  const payer = mailbox(payerEmail);
  if (order.presente) return payer && payer.toLowerCase() !== checkout.toLowerCase() ? payer : "";
  return checkout || payer;
}

function lineSummary(item: OrderLine): string {
  const grind = item.variantes?.moagem?.replace(/_/g, " ");
  return [item.quantidade + " × " + (item.produtos?.nome || "Produto"), grind].filter(Boolean).join(" · ");
}

/** Notification errors cannot roll back a payment or prevent the owner notification. */
async function tellEveryone(admin: Admin, orderId: string, payerEmail: string | null, ownerEmail: string): Promise<void> {
  const { data: order, error } = await table<NotificationOrder>(admin, "pedidos")
    .select("order_number, user_id, email_visitante, endereco_entrega, presente, total, metodo_pagamento, itens_pedido(quantidade, produtos(nome), variantes(moagem))")
    .eq("id", orderId).single();
  if (error || !order) {
    console.error("[pedido] Não foi possível consultar o pedido para notificação", orderId);
    return;
  }
  const contact = contactOf(order.endereco_entrega);
  const email = await buyerEmail(admin, order, contact, payerEmail);
  const items: OrderLine[] = order.itens_pedido ?? [];
  const facts = {
    orderId,
    orderNumber: order.order_number,
    total: Number(order.total).toFixed(2).replace(".", ","),
    paymentMethod: order.metodo_pagamento === "pix" ? "Pix" : "Cartão",
    itemCount: items.reduce((total, item) => total + Number(item.quantidade), 0),
    itemSummary: items.map(lineSummary).join("\n"),
  };
  const send = async (type: string, to: string, data: Record<string, unknown>) => {
    try {
      const result = await admin.functions.invoke("send-email", { body: { type, to, data } });
      if (!result.error && result.data?.success === true) return true;
    } catch {
      // Do not log the provider response: it can include contact information.
    }
    console.error("[pedido] Falha ao enviar", type, orderId);
    return false;
  };
  const confirmed = email && await send("order_confirmation", email, facts);
  await send("admin_new_order", ownerEmail, {
    ...facts,
    customerEmail: email || "—",
    customerName: contact.destinatario,
    customerPhone: contact.telefone,
    confirmationFailed: !confirmed,
  });
}
