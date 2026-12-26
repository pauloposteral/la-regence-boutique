import { Link } from "react-router-dom";
import PersonPhoto from "@/components/PersonPhoto";
import { CLUB_PLANS, PACK_GRAMS } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

/** The club with its three sizes already priced: touching one is the first step of the subscription. */
const ClubPanel = () => (
  <div className="flex h-full flex-col bg-cherry p-4 pb-9 text-cream-100 lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[1fr_auto] lg:gap-x-8 lg:p-7">
    <div className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-4 lg:contents">
      <div className="self-center lg:self-end">
        <h2 className="type-page text-white lg:!text-[4.25rem]"><span className="max-lg:block">Café</span> <span className="max-lg:block">bom</span> <em className="not-italic text-marigold lg:block"><span className="max-lg:block">todo</span> <span className="max-lg:block">mês</span></em></h2>
        <p className="mt-3 hidden max-w-[28ch] font-body text-xl leading-snug lg:block">Você escolhe quanto, a gente mói e manda. O frete vai junto.</p>
      </div>
      <PersonPhoto name="clube" eager sizes="(min-width: 1024px) 24rem, 60vw" className="h-full min-h-0 w-full rounded-2xl object-[50%_78%] lg:row-span-2 lg:h-[23.5rem] lg:w-[17.6rem]" />
    </div>
    <p className="mt-3 font-body text-[17px] leading-snug lg:hidden">Você escolhe quanto, a gente mói e manda. O frete vai junto.</p>
    <ul className="mt-3 grid grid-cols-3 gap-2 lg:mt-6 lg:max-w-[25rem] lg:gap-2.5">
      {CLUB_PLANS.map((plan) => (
        <li key={plan.tipo}>
          <Link
            to={`/assinatura?plano=${plan.tipo}#planos`}
            aria-label={`${plan.packs} ${plan.packs === 1 ? "pacote" : "pacotes"} de ${PACK_GRAMS} g por mês, ${formatBRL(plan.price)}${plan.highlight ? `, ${plan.highlight.toLowerCase()}` : ""}`}
            className={cn("flex h-full flex-col items-center rounded-2xl border px-1 py-2.5 text-center font-body leading-tight transition-colors active:scale-[0.97] lg:py-3", plan.highlight ? "border-label bg-label text-plum hover:bg-white" : "border-white/40 text-white hover:border-label")}
          >
            <span className="type-section !leading-none lg:!text-5xl">{plan.packs}</span>
            <span className="mt-1 text-[0.9375rem] lg:text-base">{plan.packs === 1 ? "pacote" : "pacotes"}</span>
            <span className="mt-0.5 text-[17px] font-semibold tabular-nums lg:text-xl">{formatBRL(plan.price).replace(",00", "")}</span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default ClubPanel;
