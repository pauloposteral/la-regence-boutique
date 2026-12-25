import type { Produto } from "@/hooks/useProdutos";
import StoreIcon, { STORE_ICONS } from "@/components/StoreIcon";
import { BREW_METHODS, type Grind } from "@/lib/grind";
import { coffeeName } from "@/lib/catalog";
import { choicePill, choiceRow } from "@/lib/choice";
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

const ClubPreferences = ({ coffees, coffeeId, onCoffee, methodId, onMethod }: ClubPreferencesProps) => (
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
      <div className="mt-3 flex flex-wrap gap-2">
        {BREW_METHODS.map((method) => (
          <label key={method.id} className={choicePill(methodId === method.id, "gap-2 py-1 pl-2")}>
            <input type="radio" name="club-method" checked={methodId === method.id} onChange={() => onMethod(method.id, method.grind)} className="sr-only" />
            <StoreIcon name={STORE_ICONS.find((name) => name === method.id) ?? "xicara"} className="h-9 w-9" /> {method.id === "moedor" ? "Tenho moedor, em grãos" : method.label}
          </label>
        ))}
      </div>
    </fieldset>
  </div>
);

export default ClubPreferences;
