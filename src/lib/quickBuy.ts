import { MAX_ITEM_QUANTITY } from "./cartSanitize";
import { grindFromParam, type Grind } from "./grind";

/**
 * The quick purchase lives in the address (`?comprar=lr-caramelo-250g`). WHY: the back button of the phone closes it,
 * and the same address opens the purchase straight from a story, a message or the Tião.
 */
export interface QuickBuyRequest {
  slug: string;
  grind?: Grind | null;
  /** Grams of one pack. The matching catalogue variant supplies the price and stock. */
  weight?: number | null;
  packs?: number;
}

/** In the place of a coffee: the purchase takes what is in the cart. */
export const CART_SLUG = "carrinho";
export const CART_LINK = `/?comprar=${CART_SLUG}`;

const PARAMS = ["comprar", "moagem", "peso", "pacotes"] as const;
const ORDER_KEY = "lr-compra-rapida";

export function quickBuySearch(current: string, { slug, grind, weight, packs }: QuickBuyRequest): string {
  const params = new URLSearchParams(withoutQuickBuy(current));
  params.set("comprar", slug);
  if (grind) params.set("moagem", grind);
  if (slug !== CART_SLUG && weight != null && Number.isSafeInteger(weight) && weight > 0) params.set("peso", String(weight));
  if (packs) params.set("pacotes", String(packs));
  return `?${params}`;
}

export function readQuickBuy(params: URLSearchParams): { slug: string; grind: Grind | null; weight?: number; packs: number } | null {
  const slug = params.get("comprar") ?? "";
  if (!/^[a-z0-9-]{2,120}$/.test(slug)) return null;
  const grams = params.get("peso") ?? "";
  const weight = Number(grams);
  const packs = Number(params.get("pacotes"));
  return {
    slug, grind: grindFromParam(params.get("moagem")),
    ...(slug !== CART_SLUG && /^[1-9]\d*$/.test(grams) && Number.isSafeInteger(weight) ? { weight } : {}),
    packs: Number.isInteger(packs) && packs >= 1 ? Math.min(packs, MAX_ITEM_QUANTITY) : 1,
  };
}

export function withoutQuickBuy(search: string): string {
  const params = new URLSearchParams(search);
  PARAMS.forEach((param) => params.delete(param));
  return params.size > 0 ? `?${params}` : "";
}

/** Written before leaving to pay: an order bought this way never touched the cart, and has its own way back. */
export function keepQuickOrder(orderId: string, request: QuickBuyRequest): void {
  try { sessionStorage.setItem(ORDER_KEY, JSON.stringify({ orderId, link: `/${quickBuySearch("", request)}` })); }
  catch (error: unknown) { console.warn("[compra] pedido rápido não guardado", error); }
}

/** The address that opens this same purchase again; null when the order came from the cart. */
export function quickOrderLink(orderId: string | null): string | null {
  if (!orderId) return null;
  try {
    const kept = JSON.parse(sessionStorage.getItem(ORDER_KEY) ?? "null") as { orderId?: string; link?: string } | null;
    return kept?.orderId === orderId && kept.link ? kept.link : null;
  } catch { return null; } // Blocked storage: the page treats it as an order of the cart.
}
