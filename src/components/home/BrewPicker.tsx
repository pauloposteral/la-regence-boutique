import { useState } from "react";
import { Coffee, CupSoda, Droplets, Flame, Bean, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useProdutos } from "@/hooks/useProdutos";
import { isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = { coador: Droplets, italiana: Flame, espresso: Coffee, prensa: CupSoda, moedor: Bean };

/** The methods of the old opening page, now answering: tap yours and see the grind to ask for. */
const BrewPicker = () => {
  const [chosen, setChosen] = useState(BREW_METHODS[0]);
  const { data: products = [] } = useProdutos();
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && isAvailable(product))).slice(0, 2);
  return (
    <section aria-labelledby="metodos" className="bg-card py-12 lg:py-24">
      <div className="mx-auto max-w-[90rem] px-5 lg:px-[4.5vw]">
        <h2 id="metodos" className="text-center font-display text-[2.5rem] leading-[1.02] text-brown-dark lg:text-7xl">Como você <em className="font-medium text-gold-ink">prepara?</em></h2>
        <div role="group" aria-labelledby="metodos" className="mt-7 grid grid-cols-3 gap-x-2 gap-y-5 lg:mt-14 lg:grid-cols-5">
          {BREW_METHODS.map((method) => {
            const Icon = ICONS[method.id] ?? Coffee;
            const selected = method.id === chosen.id;
            return (
              <button key={method.id} type="button" aria-pressed={selected} onClick={() => setChosen(method)} className="group flex flex-col items-center gap-2.5 rounded-xl py-1 font-body text-[15px] font-medium leading-tight text-brown-dark lg:gap-4 lg:text-lg">
                <span className={cn("flex h-16 w-16 items-center justify-center rounded-full border transition-colors lg:h-24 lg:w-24", selected ? "border-brown-deep bg-brown-deep text-gold" : "border-cream-500 text-brown group-hover:border-gold-ink")}>
                  <Icon className="h-7 w-7 lg:h-9 lg:w-9" strokeWidth={1.5} aria-hidden="true" />
                </span>
                {method.label}
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="mx-auto mt-7 max-w-2xl rounded-2xl bg-background p-5 text-center lg:mt-12 lg:p-9">
          <p className="font-display text-2xl leading-tight text-brown-dark lg:text-4xl">{chosen.grind === "graos" ? "Peça em grãos" : `Peça a moagem ${GRIND_LABELS[chosen.grind].toLowerCase()}`}</p>
          <p className="mt-2 font-body text-[17px] leading-snug text-brown lg:text-xl">{chosen.tip}</p>
          <div className="mt-5 grid gap-2.5 sm:flex sm:justify-center">
            {coffees.map((coffee) => <Button key={coffee.id} asChild variant="outline"><Link to={`/cafe/${coffee.slug}?moagem=${chosen.grind}`}>{coffee.nome} {chosen.grind === "graos" ? "em grãos" : "já moído"}</Link></Button>)}
          </div>
        </div>
      </div>
    </section>
  );
};

export default BrewPicker;
