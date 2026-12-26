import type { Produto } from "@/hooks/useProdutos";
import MethodPerson from "@/components/MethodPerson";
import PackPhoto from "@/components/product/PackPhoto";
import StoreIcon, { STORE_ICONS } from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { coffeeName } from "@/lib/catalog";
import { choicePiece } from "@/lib/choice";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { listNotes } from "@/lib/notes";
import { packArt } from "@/lib/packArt";
import { TONES, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface ClubCoffeeProps {
  coffees: Produto[];
  /** Product id of the fixed coffee; null means a surprise every month. */
  coffeeId: string | null;
  onCoffee: (id: string | null) => void;
}

/** A coffee of the club: the whole color is the choice, and the ring says which one is chosen. */
const card = (tone: Tone, chosen: boolean) => cn(
  "relative flex min-h-0 flex-1 cursor-pointer items-center gap-4 rounded-2xl px-4 py-2 font-body leading-tight transition-shadow has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[hsl(var(--focus))]",
  TONES[tone].ground, TONES[tone].text, chosen && "shadow-[0_0_0_3px_hsl(var(--background)),0_0_0_6px_hsl(var(--plum))]",
);

const Chosen = () => <span aria-hidden="true" className="ml-auto shrink-0 rounded-full bg-plum px-3 py-1 text-[0.875rem] font-semibold text-label low:hidden">Escolhido</span>;

/** Which coffee comes every month. */
export const ClubCoffee = ({ coffees, coffeeId, onCoffee }: ClubCoffeeProps) => (
  <fieldset className="flex h-full flex-col">
    <legend className="type-sub float-left text-plum">Qual café?</legend>
    <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3.5 lg:max-h-[30rem] lg:gap-4">
      <label className={card("cherry", coffeeId === null)}>
        <input type="radio" name="club-coffee" checked={coffeeId === null} onChange={() => onCoffee(null)} className="sr-only" />
        <TiaoPose pose="festa" size={80} className="h-full max-h-28 min-h-[3.5rem] w-20 object-contain" />
        <span className="min-w-0"><span className="type-name block text-label">Surpresa do mês</span><span className="mt-1 block text-[15px] lg:text-base">A gente escolhe por você</span></span>
        {coffeeId === null && <Chosen />}
      </label>
      {coffees.map((coffee) => (
        <label key={coffee.id} className={card(packArt(coffee.slug)?.ground ?? "plum", coffeeId === coffee.id)}>
          <input type="radio" name="club-coffee" checked={coffeeId === coffee.id} onChange={() => onCoffee(coffee.id)} className="sr-only" />
          <span className="block h-full max-h-36 min-h-[3.5rem] w-20 shrink-0"><PackPhoto slug={coffee.slug} photo={coffee.imagens?.[0]?.url} sizes="5rem" className="object-center" /></span>
          <span className="min-w-0">
            <span className={cn("type-name block", TONES[packArt(coffee.slug)?.ground ?? "plum"].title)}>{coffeeName(coffee.nome)}</span>
            <span className="mt-1 block text-[15px] lg:text-base">{coffee.notas_sensoriais?.length ? `Notas de ${listNotes(coffee.notas_sensoriais)}` : "Todo mês o mesmo café"}</span>
          </span>
          {coffeeId === coffee.id && <Chosen />}
        </label>
      ))}
    </div>
  </fieldset>
);

/** How it is ground, with someone making it that way. */
export const ClubGrind = ({ methodId, onMethod }: { methodId: string; onMethod: (id: string) => void }) => {
  const chosen = BREW_METHODS.find((method) => method.id === methodId) ?? BREW_METHODS[0];
  return (
    <fieldset className="flex h-full flex-col">
      <legend className="type-sub float-left text-plum">Como você prepara?</legend>
      <div className="mt-2.5 grid shrink-0 grid-cols-5 gap-1.5 lg:mt-4">
        {BREW_METHODS.map((method) => (
          <label key={method.id} className={choicePiece(methodId === method.id)}>
            <input type="radio" name="club-method" aria-label={method.id === "moedor" ? "Tenho moedor, em grãos" : method.label} checked={methodId === method.id} onChange={() => onMethod(method.id)} className="sr-only" />
            <StoreIcon name={STORE_ICONS.find((name) => name === method.id) ?? "xicara"} className="h-11 w-11 min-[360px]:h-12 min-[360px]:w-12 lg:h-16 lg:w-16" /> {method.short}
          </label>
        ))}
      </div>
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[1.1fr_1fr] items-center gap-4 lg:mt-6 lg:max-h-[24rem]">
        <MethodPerson method={chosen.id} sizes="(min-width: 1024px) 20vw, 48vw" className="h-full min-h-0 w-full rounded-2xl" />
        <p aria-live="polite" className="font-body text-base leading-snug text-brown lg:text-lg">
          <strong className="type-sub mb-1.5 block font-normal text-plum">{chosen.grind === "graos" ? "Em grãos" : `Moagem ${GRIND_LABELS[chosen.grind].toLowerCase()}`}</strong>
          {chosen.tip}
        </p>
      </div>
    </fieldset>
  );
};
