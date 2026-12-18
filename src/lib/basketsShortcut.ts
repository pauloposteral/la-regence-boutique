/** Where the baskets are sold: the order site of the café, which takes the order and the payment. */
export const BASKETS_URL = "https://pedir.cafelaregence.com.br/cesta";

/** Addresses of this site that only lead to the baskets page (owner, 18/12/2026: "Com link cafelaregence/cesta"). */
export const BASKETS_SHORTCUT = /^\/cestas?\/?$/i;

/**
 * The address the shortcut leaves for, keeping what came with the link.
 *
 * @param search - Query of the visited address, with its "?" (campaign parameters), or ""
 * @param hash - Anchor of the visited address, with its "#", or ""
 * @returns The baskets page on the order site, with the same query and anchor
 *
 * @example
 * ```ts
 * basketsUrl("?utm_source=ig", ""); // "https://pedir.cafelaregence.com.br/cesta?utm_source=ig"
 * ```
 */
export function basketsUrl(search: string, hash: string): string {
  return BASKETS_URL + search + hash;
}
