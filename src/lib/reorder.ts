import type { CartItem } from "@/contexts/CartContext";
import { variantPromo } from "./money";
import { mainPhoto, type ProductPhoto } from "./productPhotos";

/** A line of an old order together with the product as it is today. */
export interface OrderedLine {
  produto_id: string;
  quantidade: number;
  produtos: { nome: string; slug: string; preco: number; preco_promocional: number | null; estoque: number; ativo: boolean; produto_imagens: ProductPhoto[] } | null;
  variantes: { id: string; moagem: string; peso: number; preco: number; estoque: number } | null;
}

/**
 * Turns an old order into cart lines at today's price and stock. What is no longer sold comes back in `missing`,
 * so the customer is told instead of finding out at the payment.
 */
export function reorder(lines: readonly OrderedLine[]): { items: CartItem[]; missing: string[] } {
  const items: CartItem[] = [];
  const missing: string[] = [];
  for (const { produto_id, quantidade, produtos: product, variantes: variant } of lines) {
    const stock = variant?.estoque ?? product?.estoque ?? 0;
    if (!product?.ativo || stock < 1) { missing.push(product?.nome ?? "Produto"); continue; }
    const price = variant?.preco ?? product.preco;
    items.push({
      produtoId: produto_id, varianteId: variant?.id, nome: product.nome, moagem: variant?.moagem, peso: variant?.peso, preco: price,
      precoPromocional: variantPromo(product.preco, product.preco_promocional, price),
      quantidade: Math.min(quantidade, stock), imagemUrl: mainPhoto(product.slug, product.produto_imagens), slug: product.slug,
    });
  }
  return { items, missing };
}
