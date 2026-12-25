import type { Produto } from "@/hooks/useProdutos";
import StoreIcon, { STORE_ICONS } from "@/components/StoreIcon";
import { BREW_METHODS, GRIND_LABELS, type Grind } from "@/lib/grind";
import { coffeeName } from "@/lib/catalog";
import { choicePiece, choiceRow } from "@/lib/choice";
import { listNotes } from "@/lib/notes";
import { thumbnail } from "@/lib/productPhotos";

interface ClubPreferencesProps {
  coffees: Produto[];
  /** Product id of the fixed coffee; null means a surprise every month. */
  coffeeId: string | null;
  onCoffee: (id: string | null) => void;
  methodId: string;
  onMethod: (id: string, grind: Grind) => void;
}

const ClubPreferences = ({ coffees, coffeeId, onCoffee, methodId, onMethod }: ClubPreferencesProps) => {
  const chosen = BREW_METHODS.find((method) => method.id === methodId) ?? BREW_METHODS[0];
  return (
  <div className="space-y-8">
    <fieldset>
      <legend className="font-display text-2xl text-brown-dark lg:text-3xl">Qual café?</legend>
      <div className="mt-3 grid gap-2.5">
        <label className={choiceRow(coffeeId === null, "flex items-center gap-4 p-2 pr-4")}>
          <input type="radio" name="club-coffee" checked={coffeeId === null} onChange={() => onCoffee(null)} className="sr-only" />
          <img src="/tiao/festa.webp" alt="" width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0" />
          <span className="leading-snug">
            <span className="block text-base font-semibold text-brown-dark">Surpresa do mês</span>
            <span className="text-sm text-muted-foreground">A gente escolhe por você</span>
          </span>
        </label>
        {coffees.map((coffee) => (
          <label key={coffee.id} className={choiceRow(coffeeId === coffee.id, "flex items-center gap-4 p-2 pr-4")}>
            <input type="radio" name="club-coffee" checked={coffeeId === coffee.id} onChange={() => onCoffee(coffee.id)} className="sr-only" />
            {coffee.imagens?.[0] && <img src={thumbnail(coffee.imagens[0].url)} alt="" width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
            <span className="leading-snug">
              <span className="block text-base font-semibold text-brown-dark">{coffeeName(coffee.nome)}</span>
              <span className="text-sm text-muted-foreground">{coffee.notas_sensoriais?.length ? `Notas de ${listNotes(coffee.notas_sensoriais)}` : "Todo mês o mesmo café"}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>

    <fieldset>
      <legend className="font-display text-2xl text-brown-dark lg:text-3xl">Como você prepara?</legend>
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {BREW_METHODS.map((method) => (
          <label key={method.id} className={choicePiece(methodId === method.id)}>
            <input type="radio" name="club-method" aria-label={method.id === "moedor" ? "Tenho moedor, em grãos" : method.label} checked={methodId === method.id} onChange={() => onMethod(method.id, method.grind)} className="sr-only" />
            <StoreIcon name={STORE_ICONS.find((name) => name === method.id) ?? "xicara"} className="h-11 w-11 min-[360px]:h-12 min-[360px]:w-12 lg:h-16 lg:w-16" /> {method.short}
          </label>
        ))}
      </div>
      <p className="mt-2.5 font-body text-[15px] text-muted-foreground">{chosen.grind === "graos" ? "Vai inteiro, para você moer na hora." : `A gente mói para você: moagem ${GRIND_LABELS[chosen.grind].toLowerCase()}.`}</p>
    </fieldset>
  </div>
  );
};

export default ClubPreferences;
