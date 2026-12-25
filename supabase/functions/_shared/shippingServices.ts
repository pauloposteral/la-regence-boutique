/**
 * Which Melhor Envio services the store offers. Shared by the quote, by the payment function and by the label.
 * WHY Correios first: the team posts at the Correios of Andradina (Paulo, 25/12/2026: "despacho pelo Correios").
 * The other carriers only appear where the Correios give no price, so no customer is left without delivery.
 */
export const CORREIOS_PAC = "1";
export const CORREIOS_SEDEX = "2";
const CORREIOS: readonly string[] = [CORREIOS_PAC, CORREIOS_SEDEX];
const MAX_OTHERS = 3;

interface Service { id: string | number; price: string | number }

/**
 * @param freeShipping the store pays: only the cheapest service is offered. Without this the customer
 *   could pick the most expensive one, also shown as free.
 */
export function offeredServices<T extends Service>(services: readonly T[], freeShipping: boolean): T[] {
  const byPrice = services.filter((service) => Number(service.price) > 0).sort((a, b) => Number(a.price) - Number(b.price));
  const correios = byPrice.filter((service) => CORREIOS.includes(String(service.id)));
  const offered = correios.length > 0 ? correios : byPrice.slice(0, MAX_OTHERS);
  return freeShipping ? offered.slice(0, 1) : offered;
}

/** SEDEX is never free: an order with free shipping keeps the economic service. */
export function freeShippingService(chosen: unknown): { id: string | null; downgraded: boolean } {
  const id = typeof chosen === "string" || typeof chosen === "number" ? String(chosen) : "";
  if (id === CORREIOS_SEDEX) return { id: CORREIOS_PAC, downgraded: true };
  return { id: id || null, downgraded: false };
}
