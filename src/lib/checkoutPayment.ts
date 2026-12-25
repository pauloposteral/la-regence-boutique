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
}

export type PaymentAnswer =
  | { status: "ready"; url: string; orderId: string | null }
  /** The server reached another total: nothing is charged before the customer sees it. */
  | { status: "changed"; total: number };

/**
 * Creates the order and opens its payment page. The server recalculates everything: it only receives the items, the
 * coupon CODE and the total shown here, which serves to detect a difference and is never charged.
 */
export async function requestPayment({ items, form, coupon, total }: PaymentRequest): Promise<PaymentAnswer> {
  const { data, error } = await supabase.functions.invoke("create-checkout-payment", {
    body: { items, form, cupomCodigo: coupon, metodoPagamento: form.metodoPagamento, freteServicoId: form.frete, idempotencyKey: crypto.randomUUID(), expectedTotal: total },
  });
  const drift = await totalDrift(error);
  if (drift != null) return { status: "changed", total: drift };
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  if (!data?.url) throw new Error("A página de pagamento não abriu.");
  const confirmed = moneyValue(data.validated?.total);
  if (amountCents(confirmed) !== amountCents(total)) return { status: "changed", total: confirmed };
  return { status: "ready", url: data.url, orderId: typeof data.pedidoId === "string" ? data.pedidoId : null };
}

/** Reads the server's 409 total_drift response (thrown by functions.invoke as an HTTP error). */
async function totalDrift(error: unknown): Promise<number | null> {
  const failure = await errorBody(error);
  if (failure?.status !== 409 || failure.body.code !== "total_drift") return null;
  return moneyValue((failure.body.validated as { total?: unknown } | undefined)?.total);
}
