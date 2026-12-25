import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import CoffeeCard from "@/components/product/CoffeeCard";
import { useProdutos } from "@/hooks/useProdutos";
import { isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";

const MAX_ON_HOME = 4;

/** The coffees on sale now, with photo. Sold-out ones only appear when there is nothing else to show. */
const CoffeeShowcase = () => {
  const { data: products = [], isLoading, isError } = useProdutos();
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && product.imagens?.length));
  const available = coffees.filter(isAvailable);
  const shown = (available.length > 0 ? available : coffees).slice(0, MAX_ON_HOME);

  if (isError || (!isLoading && shown.length === 0)) return null;

  return (
    <section className="bg-background py-16 lg:py-24">
      <div className="container mx-auto px-5 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12">
          <h2 className="max-w-lg font-display text-3xl font-semibold text-brown-dark lg:text-5xl">Os cafés da casa</h2>
          <Link to="/cafes" className="inline-flex min-h-11 items-center gap-2 font-body text-sm font-medium text-gold-ink hover:underline">
            Ver a loja toda <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className={`grid gap-5 sm:grid-cols-2 lg:gap-8 ${shown.length > 2 ? "xl:grid-cols-4" : ""}`}>
          {isLoading
            ? [0, 1].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-cream-300" />)
            : shown.map((coffee, i) => <CoffeeCard key={coffee.id} product={coffee} eager={i === 0} />)}
        </div>
      </div>
    </section>
  );
};

export default CoffeeShowcase;
