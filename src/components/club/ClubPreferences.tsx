import { cn } from "@/lib/utils";
import type { Produto } from "@/hooks/useProdutos";
import { BREW_METHODS, type Grind } from "@/lib/grind";
import { coffeeName } from "@/lib/catalog";
import { listNotes } from "@/components/product/CoffeeCard";

interface ClubPreferencesProps {
  coffees: Produto[];
  /** Product id of the fixed coffee; null means a surprise every month. */
  coffeeId: string | null;
  onCoffee: (id: string | null) => void;
  methodId: string;
  onMethod: (id: string, grind: Grind) => void;
}

const optionClass = (active: boolean) =>
  cn(
    "relative flex cursor-pointer items-center gap-4 rounded-2xl border-2 bg-card p-3 pr-5 font-body transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
    active ? "border-gold bg-gold/5" : "border-cream-400 hover:border-gold/50",
  );

const ClubPreferences = ({ coffees, coffeeId, onCoffee, methodId, onMethod }: ClubPreferencesProps) => (
  <div className="space-y-10">
    <fieldset>
      <legend className="font-display text-2xl font-semibold text-brown-dark">Qual café?</legend>
      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <label className={optionClass(coffeeId === null)}>
          <input type="radio" name="club-coffee" checked={coffeeId === null} onChange={() => onCoffee(null)} className="sr-only" />
          <img src="/tiao/festa.webp" alt="" width={72} height={72} loading="lazy" className="h-[72px] w-[72px] shrink-0" />
          <span className="leading-snug">
            <span className="block text-base font-semibold text-brown-dark">Surpresa do mês</span>
            <span className="text-sm text-muted-foreground">A gente escolhe por você</span>
          </span>
        </label>
        {coffees.map((coffee) => (
          <label key={coffee.id} className={optionClass(coffeeId === coffee.id)}>
            <input type="radio" name="club-coffee" checked={coffeeId === coffee.id} onChange={() => onCoffee(coffee.id)} className="sr-only" />
            {coffee.imagens?.[0] && <img src={coffee.imagens[0].url} alt="" width={72} height={72} loading="lazy" className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover" />}
            <span className="leading-snug">
              <span className="block text-base font-semibold text-brown-dark">{coffeeName(coffee.nome)}</span>
              <span className="text-sm text-muted-foreground">{coffee.notas_sensoriais?.length ? `Notas de ${listNotes(coffee.notas_sensoriais)}` : "Todo mês o mesmo café"}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>

    <fieldset>
      <legend className="font-display text-2xl font-semibold text-brown-dark">Como você prepara?</legend>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {BREW_METHODS.map((method) => (
          <label key={method.id} className={cn(optionClass(methodId === method.id), "min-h-12 rounded-full px-5 py-2 text-base font-medium text-brown-dark")}>
            <input type="radio" name="club-method" checked={methodId === method.id} onChange={() => onMethod(method.id, method.grind)} className="sr-only" />
            {method.id === "moedor" ? "Tenho moedor, quero em grãos" : method.label}
          </label>
        ))}
      </div>
    </fieldset>
  </div>
);

export default ClubPreferences;
