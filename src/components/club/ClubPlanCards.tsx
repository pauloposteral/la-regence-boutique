import { choiceRow } from "@/lib/choice";
import { CLUB_PLANS, cupsPerMonth, type PlanKey } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";

interface ClubPlanCardsProps {
  selected: PlanKey;
  onSelect: (plan: PlanKey) => void;
}

/** The three plans as a radio group, read by what arrives: the packs, how many cups they make and the price. */
const ClubPlanCards = ({ selected, onSelect }: ClubPlanCardsProps) => (
  <fieldset>
    <legend className="sr-only">Plano do Clube</legend>
    <div className="grid gap-2.5">
      {CLUB_PLANS.map((plan) => (
        <label key={plan.tipo} className={choiceRow(plan.tipo === selected, "flex items-center justify-between gap-4 px-4 py-3.5 leading-snug")}>
          <input type="radio" name="club-plan" value={plan.tipo} checked={plan.tipo === selected} onChange={() => onSelect(plan.tipo)} className="sr-only" />
          <span className="min-w-0">
            <span className="block text-base font-semibold text-brown-dark lg:text-lg">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g</span>
            <span className="block text-sm text-muted-foreground lg:text-[15px]">{plan.label}, cerca de {cupsPerMonth(plan)} xícaras</span>
            {plan.highlight && <span className="block text-sm font-semibold text-gold-ink">{plan.highlight}</span>}
          </span>
          <span className="shrink-0 text-right">
            <span className="block font-display text-2xl tabular-nums text-brown-dark lg:text-3xl">{formatBRL(plan.price)}</span>
            <span className="text-sm text-muted-foreground">por mês</span>
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

export default ClubPlanCards;
