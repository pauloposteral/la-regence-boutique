import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ShelfCard from "@/components/home/ShelfCard";
import type { Mode } from "@/components/product/PurchaseMode";
import { useProdutos } from "@/hooks/useProdutos";
import { isCoffee, sortForStorefront } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Coffees on the opening page; the rest is one tap away. */
const ON_SHELF = 4;

const MODES: { value: Mode; label: string }[] = [
  { value: "uma_vez", label: "Comprar uma vez" },
  { value: "todo_mes", label: "Receber todo mês" },
];

/** The same coffees, sold in the two ways of the house: the customer changes the way, not the page. */
const CoffeeShelf = () => {
  const { data: products = [], isLoading } = useProdutos();
  const [mode, setMode] = useState<Mode>("uma_vez");
  const coffees = sortForStorefront(products.filter(isCoffee)).slice(0, ON_SHELF);

  return (
    <section aria-labelledby="nossos-cafes" className="bg-card py-12 lg:py-24">
      <div className="mx-auto max-w-[90rem] lg:px-[4.5vw]">
        <div className="px-5 text-center lg:px-0">
          <h2 id="nossos-cafes" className="font-display text-[2.5rem] leading-none text-brown-dark lg:text-7xl">Nossos cafés</h2>
          <p className="mx-auto mt-3 max-w-[36ch] font-body text-[17px] leading-snug text-brown lg:mt-5 lg:text-xl">Os mesmos que a gente serve no balcão, em Andradina.</p>
          <fieldset className="mx-auto mt-6 grid max-w-md grid-cols-2 rounded-full bg-cream-300 p-1 lg:mt-9">
            <legend className="sr-only">Como você quer comprar</legend>
            {MODES.map(({ value, label }) => (
              <label key={value} className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 font-body text-[15px] font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[hsl(var(--focus))] lg:text-base",
                value === mode ? "bg-brown-deep text-cream-100" : "text-brown hover:text-brown-dark",
              )}>
                <input type="radio" name="como-comprar" value={value} checked={value === mode} onChange={() => setMode(value)} className="sr-only" /> {label}
              </label>
            ))}
          </fieldset>
        </div>

        <ul aria-busy={isLoading} className="mt-7 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mt-14 lg:grid lg:grid-cols-2 lg:gap-10 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
          {isLoading
            ? [0, 1].map((i) => <li key={i} aria-hidden="true" className="shimmer-gold aspect-[4/6] w-[78vw] max-w-sm shrink-0 rounded-2xl bg-cream-300 lg:w-auto lg:max-w-none" />)
            : coffees.map((coffee) => <li key={coffee.id} className="w-[78vw] max-w-sm shrink-0 snap-start lg:w-auto lg:max-w-none"><ShelfCard product={coffee} mode={mode} /></li>)}
        </ul>

        <p className="mt-6 text-center lg:mt-12">
          <Link to={mode === "todo_mes" ? "/assinatura" : "/cafes"} className="inline-flex min-h-11 items-center gap-2 font-body text-base font-semibold text-gold-ink underline-offset-4 hover:underline lg:text-lg">
            {mode === "todo_mes" ? "Como funciona o clube" : "Ver todos os produtos"} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </p>
      </div>
    </section>
  );
};

export default CoffeeShelf;
