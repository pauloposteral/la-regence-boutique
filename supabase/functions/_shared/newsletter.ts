/** The list of the news: who enters, who leaves and what the inbox needs to know. No Deno here, so it is tested with the store. */
export const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Subscriber { confirmed: boolean; unsubscribed_at: string | null }

/** Receives the news: confirmed the address and did not leave. */
export const isActive = (subscriber: Subscriber): boolean => subscriber.confirmed && subscriber.unsubscribed_at === null;

/** E-mails that a person can leave. The ones about an order are not news. */
const NEWS_TYPES = ["newsletter_welcome", "newsletter_edition"];

/** Gives Gmail and Apple Mail their own "unsubscribe" button, which works in one touch (RFC 8058). */
export function leaveHeaders(type: string, token: unknown, functionsHost: string): Record<string, string> | undefined {
  if (!NEWS_TYPES.includes(type) || !TOKEN.test(String(token ?? "")) || !functionsHost) return undefined;
  return {
    "List-Unsubscribe": `<${functionsHost}/functions/v1/newsletter-unsubscribe?token=${token}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** Name of one sending in the log. It is what keeps the same person from receiving the same issue twice. */
export const editionLogType = (edition: string): string => `newsletter_edition:${edition}`;

/** Who is still to receive an issue, a few at a time. */
export function nextRecipients<T extends { email: string }>(active: readonly T[], alreadySent: readonly string[], limit: number): { batch: T[]; remaining: number } {
  const done = new Set(alreadySent.map((email) => email.toLowerCase()));
  const waiting = active.filter((person) => !done.has(person.email.toLowerCase()));
  return { batch: waiting.slice(0, limit), remaining: Math.max(0, waiting.length - limit) };
}
