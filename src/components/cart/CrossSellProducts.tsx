import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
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
    <section className="border-t border-cream-400 py-5">
      <h3 className="font-display text-lg font-semibold text-brown-dark lg:text-lg">Leve também</h3>
      <ul className="mt-2">
        {suggestions.map((product) => (
          <li key={product.id}>
            <Link to={`/cafe/${product.slug}`} onClick={closeCart} className="group flex min-h-[4.5rem] items-center gap-4 font-body">
              <img src={product.imagens![0].url} alt="" width={48} height={60} loading="lazy" className="h-[60px] w-12 rounded-lg bg-cream-300 object-cover" />
              <span className="flex-1 leading-snug"><span className="block text-base font-medium text-brown-dark">{product.nome}</span><span className="text-[15px] text-brown">{formatBRL(effectivePrice(product.preco, product.preco_promocional))}</span></span>
              <ArrowRight className="h-4 w-4 text-gold-ink transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default CrossSellProducts;
