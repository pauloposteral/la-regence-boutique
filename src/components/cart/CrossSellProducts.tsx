import RowLink from "@/components/RowLink";
import { useCart } from "@/contexts/CartContext";
import { useProdutos } from "@/hooks/useProdutos";
import { isAvailable, sortForStorefront } from "@/lib/catalog";
import { effectivePrice, formatBRL } from "@/lib/money";

const MAX_SUGGESTIONS = 2;

/** Something that goes with the coffee. It opens the product page, where the grind is chosen. */
const CrossSellProducts = () => {
  const { items, closeCart } = useCart();
  const { data: products = [] } = useProdutos();
  const inCart = new Set(items.map((item) => item.produtoId));
  const suggestions = sortForStorefront(products.filter((product) => !inCart.has(product.id) && isAvailable(product) && product.imagens?.length)).slice(0, MAX_SUGGESTIONS);
  if (suggestions.length === 0) return null;

  return (
    <section className="border-t border-cream-500 py-4" onClickCapture={closeCart}>
      <h3 className="font-body text-base font-semibold text-brown-dark">Leve também</h3>
      {suggestions.map((product) => (
        <RowLink key={product.id} to={`/cafe/${product.slug}`} photo={product.imagens![0].url} title={product.nome} text={formatBRL(effectivePrice(product.preco, product.preco_promocional))} />
      ))}
    </section>
  );
};

export default CrossSellProducts;
