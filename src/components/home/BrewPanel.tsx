import { useState } from "react";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { useProdutos } from "@/hooks/useProdutos";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { thumbnail } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

const PIECES: Record<string, { icon: StoreIconName; short: string }> = {
  coador: { icon: "coador", short: "Coador" },
  italiana: { icon: "italiana", short: "Italiana" },
  espresso: { icon: "espresso", short: "Espresso" },
  prensa: { icon: "prensa", short: "Prensa" },
  moedor: { icon: "moedor", short: "Moedor" },
};

/** Touch how you make coffee and see the grind to ask for, with the coffees already set to it. */
const BrewPanel = () => {
  const [chosen, setChosen] = useState(BREW_METHODS[0]);
  const { data: products = [] } = useProdutos();
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && isAvailable(product))).slice(0, 2);
  return (
    <div className="flex h-full flex-col rounded-3xl bg-card p-4 ring-1 ring-inset ring-cream-500 lg:p-7">
      <h2 id="preparo-titulo" className="beans font-display text-[2.6rem] leading-[0.94] text-brown-dark lg:text-[3.4rem]">Como você <em className="block text-gold-ink lg:inline">prepara?</em></h2>
      <div role="group" aria-labelledby="preparo-titulo" className="mt-3 grid grid-cols-5 lg:mt-3 lg:gap-2">
        {BREW_METHODS.map((method) => {
          const selected = method.id === chosen.id;
          const piece = PIECES[method.id];
          return (
            <button key={method.id} type="button" aria-pressed={selected} aria-label={method.label} onClick={() => setChosen(method)}
              className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border-b-2 py-2 font-body text-[0.875rem] leading-tight transition-colors lg:text-lg", selected ? "border-gold-ink bg-cream-200 font-semibold text-brown-dark" : "border-transparent text-brown hover:bg-cream-100")}>
              <StoreIcon name={piece?.icon ?? "xicara"} className={cn("h-12 w-12 transition-transform duration-300 lg:h-20 lg:w-20", selected && "motion-safe:scale-110")} />
              {piece?.short ?? method.label}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="my-auto flex items-center gap-2 py-3 lg:gap-6">
        <div className="min-w-0 flex-1">
        <p className="font-display text-[1.75rem] leading-none text-brown-dark lg:text-4xl">{chosen.grind === "graos" ? "Peça em grãos" : `Moagem ${GRIND_LABELS[chosen.grind].toLowerCase()}`}</p>
        <p className="mt-1.5 font-body text-[17px] leading-snug text-brown lg:text-xl">{chosen.tip}</p>
        </div>
        <StoreIcon key={chosen.id} name={PIECES[chosen.id]?.icon ?? "xicara"} className="h-36 w-36 motion-safe:animate-fade-in lg:hidden" />
      </div>
      <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
        {coffees.map((coffee) => (
          <li key={coffee.id}>
            <QuickBuyLink slug={coffee.slug} grind={chosen.grind} className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl bg-cream-200 p-1.5 pr-4 font-body leading-tight transition-colors hover:bg-cream-300 active:scale-[0.98]">
              {coffee.imagens?.[0] && <img src={thumbnail(coffee.imagens[0].url)} alt="" width={240} height={240} loading="lazy" className="h-12 w-12 rounded-xl bg-photo object-cover object-[50%_80%] lg:h-14 lg:w-14" />}
              <span className="min-w-0 flex-1 text-base text-brown lg:text-lg"><strong className="font-semibold text-brown-dark">{coffeeName(coffee.nome)}</strong> {chosen.grind === "graos" ? "em grãos" : "já moído"}</span>
              <span className="text-base font-semibold tabular-nums text-gold-ink lg:text-lg">{formatBRL(coffee.preco_promocional ?? coffee.preco)}</span>
            </QuickBuyLink>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default BrewPanel;
