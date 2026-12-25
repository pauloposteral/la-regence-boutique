import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { CLUB_PLANS, PACK_GRAMS } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_PHOTO } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

/** The club with its three sizes already priced: touching one is the first step of the subscription. */
const ClubPanel = () => (
  <div className="relative isolate flex h-full flex-col justify-end overflow-hidden rounded-3xl bg-brown-deep p-4 text-cream-200 lg:p-7">
    <div className="absolute inset-x-0 top-0 -z-10 h-[52%] lg:inset-y-0 lg:left-auto lg:h-auto lg:w-[56%]">
      <AlbumPhoto src={CLUB_PHOTO.url} alt={CLUB_PHOTO.alt_text ?? ""} className="object-[50%_72%] lg:object-[56%_62%]" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brown-deep via-brown-deep/10 to-transparent lg:bg-gradient-to-r lg:from-brown-deep lg:via-brown-deep/20" />
    </div>
    <h2 className="beans font-display text-[2.6rem] leading-[0.94] text-white lg:text-[3.4rem]">Café bom <em className="block text-gold-light">todo mês</em></h2>
    <p className="mt-2 max-w-[24ch] font-body text-[17px] leading-snug lg:mt-3 lg:text-xl">Frete incluído, sem fidelidade.</p>
    <ul className="mt-4 grid grid-cols-3 gap-2 lg:mt-6 lg:max-w-[25rem] lg:gap-2.5">
      {CLUB_PLANS.map((plan) => (
        <li key={plan.tipo}>
          <Link
            to={`/assinatura?plano=${plan.tipo}#planos`}
            aria-label={`${plan.packs} ${plan.packs === 1 ? "pacote" : "pacotes"} de ${PACK_GRAMS} g por mês, ${formatBRL(plan.price)}${plan.highlight ? `, ${plan.highlight.toLowerCase()}` : ""}`}
            className={cn("flex h-full flex-col items-center rounded-2xl border bg-brown-deep/90 px-1 py-3 text-center font-body leading-tight transition-colors hover:border-gold active:scale-[0.97] lg:py-3", plan.highlight ? "border-gold" : "border-white/25")}
          >
            <span className="font-display text-[2.75rem] leading-none text-white lg:text-6xl">{plan.packs}</span>
            <span className="mt-1 text-[0.9375rem] text-cream-300 lg:text-base">{plan.packs === 1 ? "pacote" : "pacotes"}</span>
            <span className="mt-1 text-[17px] font-semibold tabular-nums text-gold-light lg:text-xl">{formatBRL(plan.price).replace(",00", "")}</span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default ClubPanel;
