import { useMemo, useState } from "react";
import type { CartItem } from "@/contexts/CartContext";
import type { Produto } from "@/hooks/useProdutos";
import { GRIND_LABELS, type Grind } from "@/lib/grind";
import { variantPromo } from "@/lib/money";
import { packOffers } from "@/lib/packOffers";

export interface ProductVariant { id: string; moagem: Grind; peso: number; preco: number; estoque: number }
export type ProductWithVariants = Produto & { variantes: ProductVariant[] };

const GRIND_ORDER = Object.keys(GRIND_LABELS) as Grind[];

/** The grind, the size and the quantity of one coffee, with the price and the stock that go with them. */
export function useProductChoice(product: ProductWithVariants, start: { grind?: Grind | null; weight?: number | null; packs?: number } = {}) {
  // A quick-buy link fixes the pack size. A grind change must never substitute another size.
  const variants = useMemo(() => start.weight == null
    ? product.variantes
    : product.variantes.filter((v) => v.peso === start.weight), [product.variantes, start.weight]);
  const grinds = useMemo(() => GRIND_ORDER.filter((grind) => variants.some((v) => v.moagem === grind)), [variants]);
  const [chosenGrind, setGrind] = useState<Grind | null>(start.grind ?? null);
  const [chosenWeight, setWeight] = useState<number | null>(start.weight ?? null);
  const [wanted, setQuantity] = useState(start.packs ?? 1);

  const grind = chosenGrind && grinds.includes(chosenGrind) ? chosenGrind : grinds[0] ?? null;
  const weights = [...new Set(variants.filter((v) => v.moagem === grind).map((v) => v.peso))].sort((a, b) => a - b);
  const weight = chosenWeight && weights.includes(chosenWeight) ? chosenWeight : weights[0] ?? null;
  const variant = variants.find((v) => v.moagem === grind && v.peso === weight);

  const price = variant?.preco ?? product.preco;
  let promo: number | undefined;
  try { promo = variantPromo(product.preco, product.preco_promocional, price); } catch { promo = NaN; }
  const unitPrice = promo ?? price;
  // Every grind comes out of the same bags, so the product total is also a limit.
  const stock = Math.min(variant?.estoque ?? product.estoque, product.estoque);
  const quantity = Math.max(1, Math.min(wanted, Math.max(1, stock)));

  const item: CartItem = {
    produtoId: product.id, varianteId: variant?.id, nome: product.nome, moagem: grind ?? undefined, peso: weight ?? undefined,
    preco: price, precoPromocional: promo, quantidade: quantity, imagemUrl: product.imagens?.[0]?.url, slug: product.slug,
  };

  return {
    grinds, grind, setGrind, weights, weight, setWeight, variant, quantity, setQuantity,
    price, promo, unitPrice, stock, available: stock > 0, offers: packOffers(unitPrice, stock), item,
  };
}

export type ProductChoice = ReturnType<typeof useProductChoice>;
