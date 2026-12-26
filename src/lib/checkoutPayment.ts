import type { CheckoutForm } from "@/components/checkout/types";
import type { CartItem } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { amountCents } from "../../supabase/functions/_shared/checkoutAmounts";
import { errorBody } from "./functionError";
import { moneyValue } from "./money";

interface PaymentRequest {
  items: CartItem[];
  form: CheckoutForm;
  coupon: string | null;
  /** What the customer sees on the button. */
  total: number;
  /** The page can show the payment itself. Without it the answer is always the address of the payment page. */
  inside?: boolean;
}
export interface PixInside { kind: "pix"; code: string; image: string; expiresAt: number }
export interface CardInside { kind: "card"; clientSecret: string; publishableKey: string }

export type PaymentAnswer =
  | { status: "ready"; url: string; orderId: string | null }
  /** The payment happens here: the code of the Pix or the fields of the card. */
  | { status: "inside"; payment: PixInside | CardInside; orderId: string }
  /** The server reached another total: nothing is charged before the customer sees it. */
  | { status: "changed"; total: number };

/**
 * Creates the order and opens its payment page. The server recalculates everything: it only receives the items, the
 * coupon CODE and the total shown here, which serves to detect a difference and is never charged.
 */
export async function requestPayment({ items, form, coupon, total, inside = false }: PaymentRequest): Promise<PaymentAnswer> {
  const { data, error } = await supabase.functions.invoke("create-checkout-payment", {
    body: { items, form, cupomCodigo: coupon, metodoPagamento: form.metodoPagamento, freteServicoId: form.frete, idempotencyKey: crypto.randomUUID(), expectedTotal: total, ...(inside ? { dentro: true } : {}) },
  });
  const drift = await totalDrift(error);
  if (drift != null) return { status: "changed", total: drift };
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  const payment = insideOf(data);
  if (!data?.url && !payment) throw new Error("O pagamento não abriu.");
  const confirmed = moneyValue(data.validated?.total);
  if (amountCents(confirmed) !== amountCents(total)) return { status: "changed", total: confirmed };
  const orderId = typeof data.pedidoId === "string" ? data.pedidoId : null;
  return payment && orderId ? { status: "inside", payment, orderId } : { status: "ready", url: data.url, orderId };
}

interface InsideAnswer { pix?: { code?: unknown; image?: unknown; expiresAt?: unknown }; card?: { clientSecret?: unknown; publishableKey?: unknown } }

function insideOf(data: InsideAnswer | null): PixInside | CardInside | null {
  const { pix, card } = data ?? {};
  if (typeof pix?.code === "string" && typeof pix.image === "string" && typeof pix.expiresAt === "number") return { kind: "pix", code: pix.code, image: pix.image, expiresAt: pix.expiresAt };
  if (typeof card?.clientSecret === "string" && typeof card.publishableKey === "string") return { kind: "card", clientSecret: card.clientSecret, publishableKey: card.publishableKey };
  return null;
}

export type PaymentState = "paid" | "waiting" | "over";

/** Asks the store whether an order was paid. A failure of the network is "waiting": the page asks again. */
export async function paymentState(orderId: string): Promise<PaymentState> {
  const { data, error } = await supabase.functions.invoke("payment-status", { body: { pedidoId: orderId } });
  if (error) { console.warn("[pagamento] situação", error); return "waiting"; }
  return data?.state === "paid" || data?.state === "over" ? data.state : "waiting";
}

/** Reads the server's 409 total_drift response (thrown by functions.invoke as an HTTP error). */
async function totalDrift(error: unknown): Promise<number | null> {
  const failure = await errorBody(error);
  if (failure?.status !== 409 || failure.body.code !== "total_drift") return null;
  return moneyValue((failure.body.validated as { total?: unknown } | undefined)?.total);
}
