import { useState } from "react";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import PersonPhoto, { type PersonName } from "@/components/PersonPhoto";
import PackPhoto from "@/components/product/PackPhoto";
import StoreIcon, { STORE_ICONS, type StoreIconName } from "@/components/StoreIcon";
import { useProdutos } from "@/hooks/useProdutos";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { packArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

const iconOf = (id: string): StoreIconName => STORE_ICONS.find((name) => name === id) ?? "xicara";

/** Who is making it that way, and the part of the scene that matters. */
const PERSON_OF: Record<string, PersonName> = { coador: "coado", italiana: "avo", espresso: "barista", prensa: "moedor", moedor: "caramelo" };
const PLACE_OF: Record<string, string> = { italiana: "object-[24%_62%]", prensa: "object-[60%_50%]" };

/** Touch how you make coffee and see the grind to ask for, with the coffees already set to it. */
const BrewPanel = () => {
  const [chosen, setChosen] = useState(BREW_METHODS[0]);
  const { data: products = [] } = useProdutos();
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && isAvailable(product))).slice(0, 2);
  return (
    <div className="flex h-full flex-col bg-paper p-4 lg:grid lg:grid-cols-[1fr_auto] lg:gap-x-8 lg:p-7">
      <div className="lg:col-start-1">
        <h2 id="preparo-titulo" className="type-section whitespace-nowrap text-plum lg:!text-[3.75rem]">Como você <em className="not-italic text-cherry">prepara?</em></h2>
        <div role="group" aria-labelledby="preparo-titulo" className="mt-2 grid grid-cols-5 lg:mt-4 lg:gap-2">
          {BREW_METHODS.map((method) => {
            const selected = method.id === chosen.id;
            return (
              <button key={method.id} type="button" aria-pressed={selected} aria-label={method.label} onClick={() => setChosen(method)}
                className={cn("flex min-w-0 flex-col items-center gap-0.5 rounded-xl border-b-2 py-1.5 font-body text-[0.875rem] leading-tight transition-colors lg:py-2 lg:text-lg", selected ? "border-marigold bg-white font-semibold text-plum" : "border-transparent text-brown hover:bg-white/50")}>
                <StoreIcon name={iconOf(method.id)} className={cn("h-11 w-11 transition-transform duration-300 lg:h-16 lg:w-16", selected && "motion-safe:scale-110")} />
                {method.short}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-4 lg:contents">
        <PersonPhoto key={chosen.id} name={PERSON_OF[chosen.id] ?? "coado"} sizes="(min-width: 1024px) 20rem, 48vw" className={cn("h-full min-h-0 w-full rounded-2xl motion-safe:animate-fade-in lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:h-[23.5rem] lg:w-[17.6rem]", PLACE_OF[chosen.id])} />
        <div aria-live="polite" className="self-center lg:col-start-1 lg:py-5">
          <p className="type-sub text-plum lg:!text-4xl">{chosen.grind === "graos" ? "Peça em grãos" : `Moagem ${GRIND_LABELS[chosen.grind].toLowerCase()}`}</p>
          <p className="mt-1.5 font-body text-base leading-snug text-brown lg:text-xl">{chosen.tip}</p>
        </div>
      </div>
      <ul className="mt-3 grid shrink-0 grid-cols-2 gap-2 lg:col-start-1 lg:mt-0 lg:gap-3">
        {coffees.map((coffee) => {
          const tone = TONES[packArt(coffee.slug)?.ground ?? "plum"];
          return (
            <li key={coffee.id}>
              <QuickBuyLink slug={coffee.slug} grind={chosen.grind} className={cn("flex h-full min-h-[4.5rem] items-center gap-2 rounded-2xl px-2 py-1.5 font-body leading-tight transition-transform active:scale-[0.98]", tone.ground, tone.text)}>
                <span className="block h-14 w-10 shrink-0 lg:h-16 lg:w-12"><PackPhoto slug={coffee.slug} photo={coffee.imagens?.[0]?.url} sizes="3rem" /></span>
                <span className="min-w-0"><strong className="type-tab block">{coffeeName(coffee.nome)}</strong><span className="mt-1 block text-[15px] font-semibold tabular-nums">{formatBRL(coffee.preco_promocional ?? coffee.preco)}</span></span>
              </QuickBuyLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default BrewPanel;
