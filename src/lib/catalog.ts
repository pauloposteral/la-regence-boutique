import type { Produto } from "@/hooks/useProdutos";

type CatalogItem = Pick<Produto, "estoque" | "destaque" | "preco" | "preco_promocional" | "categoria" | "notas_sensoriais">;

/** Below this many products the shelves are quicker to read than a search box. */
export const SEARCH_FROM = 8;

/** Coffee, as opposed to mugs, kits and brewers. */
export function isCoffee(product: Pick<Produto, "categoria">): boolean {
  return /caf[eé]s/i.test(product.categoria?.nome ?? "");
}

export function isAvailable(product: Pick<Produto, "estoque">): boolean {
  return product.estoque > 0;
}

/** Available first, then featured, keeping the order of the catalogue inside each group. */
export function sortForStorefront<T extends CatalogItem>(products: readonly T[]): T[] {
  return [...products].sort(
    (a, b) => Number(isAvailable(b)) - Number(isAvailable(a)) || Number(b.destaque) - Number(a.destaque),
  );
}

/** "LR Mel 500 g" → "LR Mel": the club sends its own 250 g packs, so the weight would mislead. */
export function coffeeName(name: string): string {
  return name.replace(/\s*[-–]?\s*\d+(?:[.,]\d+)?\s*(?:g|kg)\s*$/i, "");
}
