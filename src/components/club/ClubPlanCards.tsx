import { Check } from "lucide-react";
import { CLUB_PLANS, cupsPerMonth, type PlanKey } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

interface ClubPlanCardsProps {
  selected: PlanKey;
  onSelect: (plan: PlanKey) => void;
}

/** The three plans as a radio group: the price, what arrives and how long it lasts. */
const ClubPlanCards = ({ selected, onSelect }: ClubPlanCardsProps) => (
  <fieldset>
    <legend className="sr-only">Plano do Clube</legend>
    <div className="grid gap-4 md:grid-cols-3">
      {CLUB_PLANS.map((plan) => {
        const active = plan.tipo === selected;
        return (
          <label
            key={plan.tipo}
            className={cn(
              "relative flex cursor-pointer flex-col rounded-2xl border-2 bg-card p-5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[hsl(var(--focus))]",
              active ? "border-gold bg-gold/5" : "border-cream-400 hover:border-gold/50",
            )}
          >
            <input type="radio" name="club-plan" value={plan.tipo} checked={active} onChange={() => onSelect(plan.tipo)} className="sr-only" />
            <span className="flex items-start justify-between gap-3">
              <span className="font-display text-xl font-semibold text-brown-dark">{plan.label}</span>
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", active ? "border-gold bg-gold text-brown-deep" : "border-cream-600")} aria-hidden="true">
                {active && <Check className="h-4 w-4" />}
              </span>
            </span>
            {plan.highlight && <span className="mt-1 font-body text-sm font-medium text-gold-ink">{plan.highlight}</span>}
            <span className="mt-4 font-body text-3xl font-semibold tabular-nums text-brown-dark">
              {formatBRL(plan.price)}
              <span className="text-base font-normal text-muted-foreground"> por mês</span>
            </span>
            <span className="mt-4 border-t border-cream-400 pt-4 font-body text-[15px] leading-relaxed text-brown">
              <strong className="block font-semibold text-brown-dark">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g</strong>
              Cerca de {cupsPerMonth(plan)} xícaras. {plan.summary}.
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

export default ClubPlanCards;
