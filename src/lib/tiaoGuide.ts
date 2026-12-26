import type { Produto } from "@/hooks/useProdutos";
import { BREW_METHODS, type BrewMethod } from "./grind";
import { isAvailable, isCoffee } from "./catalog";
import { effectivePrice } from "./money";

/** How much coffee the customer wants to take home now. */
export type Amount = "provar" | "todo_dia";

/** Grams written in the name of the product ("LR Mel 500 g"); null when it has none. */
export function packGrams(name: string): number | null {
  const match = name.match(/(\d+(?:[.,]\d+)?)\s*(kg|g)\b/i);
  if (!match) return null;
  const value = Number(match[1].replace(",", "."));
  return match[2].toLowerCase() === "kg" ? value * 1000 : value;
}

/**
 * The coffee the Tião suggests: the smallest pack to try, the best price per gram for every day.
 * Only coffee in stock is suggested; undefined means there is none to sell now.
 */
export function suggestCoffee(products: readonly Produto[], amount: Amount): Produto | undefined {
  const options = products
    .filter((product) => isCoffee(product) && isAvailable(product))
    .map((product) => ({ product, grams: packGrams(product.nome) }))
    .filter((option): option is { product: Produto; grams: number } => option.grams !== null);
  const pricePerGram = (option: { product: Produto; grams: number }) => {
    try { return effectivePrice(option.product.preco, option.product.preco_promocional) / option.grams; }
    catch { return Infinity; } // A broken price goes to the end of the line; the product page explains it.
  };
  options.sort((a, b) => (amount === "provar" ? a.grams - b.grams : pricePerGram(a) < pricePerGram(b) ? -1 : 1));
  return options[0]?.product;
}

export function brewMethod(id: string): BrewMethod | undefined {
  return BREW_METHODS.find((method) => method.id === id);
}

/** Address of the product page with the grind already chosen. */
export function productLink(slug: string, method: BrewMethod | undefined): string {
  return `/cafe/${slug}${method ? `?moagem=${method.grind}` : ""}`;
}

/** Pages where the customer is paying, signing in or watching the TV: the Tião stays out of the way. */
export function hidesTiao(pathname: string): boolean {
  return /^\/(checkout|auth|admin|video|reset-password)(\/|$)/.test(pathname);
}

/** Where the customer is already choosing, he waits to be called: his message would stay over the prices or over the button. */
export function keepsTiaoQuiet(pathname: string): boolean {
  return /^\/(assinatura|cafe)(\/|$)/.test(pathname);
}
