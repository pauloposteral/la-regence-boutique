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
    <legend className="type-sub text-plum">Quanto café por mês?</legend>
    <div className="mt-2 grid gap-1.5 lg:mt-4 lg:gap-2.5">
      {CLUB_PLANS.map((plan) => (
        <label key={plan.tipo} className={choiceRow(plan.tipo === selected, "flex items-center gap-3 px-3.5 py-2 leading-tight max-[350px]:gap-2 max-[350px]:px-2.5 lg:py-3.5")}>
          <input type="radio" name="club-plan" value={plan.tipo} checked={plan.tipo === selected} onChange={() => onSelect(plan.tipo)} className="sr-only" />
          <span aria-hidden="true" className="type-section w-6 shrink-0 max-[350px]:w-5 !leading-none text-cherry lg:w-9">{plan.packs}</span>
          <span className="min-w-0 flex-1">
            <span className="block whitespace-nowrap text-base font-semibold text-brown-dark lg:text-lg"><span className="sr-only">{plan.packs} </span>{plan.packs === 1 ? "pacote" : "pacotes"} de 250 g</span>
            <span className="block text-[0.875rem] text-muted-foreground lg:text-[15px]">Cerca de {cupsPerMonth(plan)} xícaras{plan.highlight && <strong className="font-semibold text-gold-ink">, {plan.highlight.toLowerCase()}</strong>}</span>
          </span>
          <span className="type-price shrink-0 text-plum max-[350px]:!text-[1.375rem]">{formatBRL(plan.price)}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export default ClubPlanCards;
