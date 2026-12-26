/** What happens to the money when the customer cancels an order. */

/** The three things that the cancellation asks of Stripe. */
export interface PaymentGateway {
  cancel(paymentIntent: string): Promise<unknown>;
  statusOf(paymentIntent: string): Promise<string>;
  refund(paymentIntent: string): Promise<{ status?: string | null }>;
}

/** `nao_devolvido`: the customer paid and the money is still with the store, so somebody has to act. */
export type Release = "sem_pagamento" | "devolvido" | "nao_devolvido";

const codeOf = (error: unknown) => (error as { code?: unknown } | null)?.code;

async function refund(stripe: PaymentGateway, paymentIntent: string): Promise<Release> {
  try {
    const { status } = await stripe.refund(paymentIntent);
    return status === "failed" || status === "canceled" ? "nao_devolvido" : "devolvido";
  } catch (error) {
    if (codeOf(error) === "charge_already_refunded") return "devolvido";
    // WHY: a Pix is only refunded from the balance already released, so a recent sale can be refused here.
    console.error("[orderRefund] Stripe refused the refund", codeOf(error) ?? "sem código");
    return "nao_devolvido";
  }
}

export async function releasePayment(stripe: PaymentGateway, order: { status: string; paymentIntent: string | null }): Promise<Release> {
  const { status, paymentIntent } = order;
  if (!paymentIntent) return status === "pendente" ? "sem_pagamento" : "nao_devolvido";
  if (status !== "pendente") return refund(stripe, paymentIntent);
  try {
    // A Pix shown in the store and not paid yet: its code stops working together with the order.
    await stripe.cancel(paymentIntent);
    return "sem_pagamento";
  } catch {
    // WHY: the customer can pay in the same second. Only Stripe knows whether money came in.
    try {
      return (await stripe.statusOf(paymentIntent)) === "succeeded" ? await refund(stripe, paymentIntent) : "sem_pagamento";
    } catch (error) {
      console.error("[orderRefund] payment not checked", codeOf(error) ?? "sem código");
      return "nao_devolvido";
    }
  }
}
