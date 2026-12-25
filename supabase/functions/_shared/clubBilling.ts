/** Charges of the club read from Stripe: which month is still unpaid, and since when. */

const DAY_SECONDS = 86_400;

interface InvoiceLike {
  id?: string;
  status?: string | null;
  amount_remaining?: number | null;
  attempted?: boolean | null;
  status_transitions?: { finalized_at?: number | null } | null;
}

export interface UnpaidInvoice {
  id: string;
  /** In reais. */
  amount: number;
  /** Unix time of the day the invoice closed. */
  since: number;
  /** `sem_tentativa`: Stripe closed the invoice and never charged the card. */
  reason: "recusada" | "sem_tentativa";
}

/**
 * The invoice, when it closed more than a day ago and nobody paid.
 * WHY a day: Stripe closes the invoice, waits about an hour and only then charges.
 */
export function unpaidInvoice(invoice: InvoiceLike | null | undefined, nowSeconds: number): UnpaidInvoice | null {
  if (!invoice?.id || (invoice.status !== "open" && invoice.status !== "uncollectible")) return null;
  const amount = invoice.amount_remaining ?? 0;
  const since = invoice.status_transitions?.finalized_at ?? null;
  if (amount <= 0 || since === null || nowSeconds - since < DAY_SECONDS) return null;
  return { id: invoice.id, amount: amount / 100, since, reason: invoice.attempted ? "recusada" : "sem_tentativa" };
}

const idOf = (value: unknown): string | null =>
  typeof value === "string" ? value : value && typeof value === "object" && typeof (value as { id?: unknown }).id === "string" ? (value as { id: string }).id : null;

/** WHY two shapes: since the 2025 versions of the Stripe API the subscription moved to `parent.subscription_details`. */
export function invoiceSubscriptionId(invoice: { subscription?: unknown; parent?: { subscription_details?: { subscription?: unknown } | null } | null }): string | null {
  return idOf(invoice.subscription) ?? idOf(invoice.parent?.subscription_details?.subscription);
}

/** End of the paid period. The same versions moved it from the subscription to its item. */
export function periodEndOf(subscription: { current_period_end?: number | null; items?: { data?: { current_period_end?: number | null }[] } }): number | null {
  return subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end ?? null;
}
