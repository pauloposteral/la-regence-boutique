/** The payment that happens without leaving the store: the Pix code and the card fields. Pure, so the tests of the store read it too. */

export const PIX_SECONDS = 3600;

export interface PixCode {
  /** The "copia e cola". */
  code: string;
  /** Address of the QR code drawn by Stripe. */
  image: string;
  /** Unix time, in seconds. */
  expiresAt: number;
}

interface IntentLike {
  status: string;
  next_action?: { pix_display_qr_code?: { data?: string | null; image_url_svg?: string | null; image_url_png?: string | null; expires_at?: number | null } | null } | null;
}

/** The code to show, or null when the bank did not give a whole one: then the page of Stripe takes over. */
export function pixCodeOf(intent: IntentLike, now = Math.floor(Date.now() / 1000)): PixCode | null {
  const pix = intent.next_action?.pix_display_qr_code;
  const image = pix?.image_url_svg || pix?.image_url_png;
  if (intent.status !== "requires_action" || !pix?.data || !image || !/^https:\/\//.test(image)) return null;
  return { code: pix.data, image, expiresAt: pix.expires_at ?? now + PIX_SECONDS };
}

/** Fields of the PaymentIntent of a Pix, confirmed on the server so that the code comes in the same answer. */
export function pixIntent(order: { id: string; cents: number; name: string; email: string }) {
  return {
    amount: order.cents,
    currency: "brl",
    // WHY the explicit method: confirming on the server needs to know which one, and here the customer already chose the Pix.
    payment_method_types: ["pix"],
    payment_method_data: { type: "pix" as const, billing_details: { name: order.name, email: order.email } },
    payment_method_options: { pix: { expires_after_seconds: PIX_SECONDS } },
    confirm: true,
    description: `Pedido ${order.id.slice(0, 8).toUpperCase()}, La Regence`,
    metadata: { pedido_id: order.id },
  };
}

export type PaymentState = "paid" | "waiting" | "over";

/** What the waiting page needs to know, from the status of the order. */
export function stateOf(status: string): PaymentState {
  if (status === "pendente") return "waiting";
  return status === "cancelado" || status === "reembolsado" ? "over" : "paid";
}

/** The publishable key is public by nature; anything else in its place is a mistake that must not reach the browser. */
export function publishableKey(value: string | undefined): string | null {
  return value && /^pk_(live|test)_[A-Za-z0-9]+$/.test(value.trim()) ? value.trim() : null;
}
