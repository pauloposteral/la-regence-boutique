import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { CLUB_PLANS, PACK_GRAMS, cupsPerMonth } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_PHOTO } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

/** The club, with its three plans already priced: choosing one here is the first step of the subscription. */
const ClubBand = () => (
  <section aria-labelledby="clube" className="bg-brown-deep text-cream-200 lg:grid lg:grid-cols-2">
    <div className="relative aspect-[5/4] overflow-hidden lg:aspect-auto lg:min-h-[48rem]">
      <AlbumPhoto src={CLUB_PHOTO.url} alt={CLUB_PHOTO.alt_text ?? ""} className="object-[50%_75%]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brown-deep to-transparent lg:inset-y-0 lg:left-auto lg:h-auto lg:w-1/4 lg:bg-gradient-to-l" />
    </div>
    <div className="flex flex-col justify-center px-5 pb-12 pt-3 lg:px-[4.5vw] lg:py-24">
      <h2 id="clube" className="font-display text-[2.5rem] leading-[1.02] text-white lg:text-7xl">Nunca fique sem <em className="block font-medium text-gold-light">o seu café</em></h2>
      <p className="mt-4 max-w-[38ch] font-body text-[17px] leading-relaxed lg:mt-7 lg:text-xl lg:leading-relaxed">Todo mês, moído do seu jeito e com o frete incluído. Cancele quando quiser.</p>
      <ul className="mt-6 grid gap-2.5 lg:mt-10 lg:gap-3.5">
        {CLUB_PLANS.map((plan) => (
          <li key={plan.tipo}>
            <Link to={`/assinatura?plano=${plan.tipo}#planos`} className={cn("group flex min-h-[4.75rem] items-center justify-between gap-3 rounded-2xl border px-4 py-3 font-body transition-colors hover:border-gold lg:px-7 lg:py-5", plan.highlight ? "border-gold bg-gold/15" : "border-cream-100/25")}>
              <span className="leading-snug">
                <strong className="block text-[17px] font-semibold text-white lg:text-2xl">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de {PACK_GRAMS} g</strong>
                <span className="text-[15px] text-cream-300 lg:text-lg">{plan.highlight ? `${plan.highlight}, ` : ""}cerca de {cupsPerMonth(plan)} xícaras</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 font-display text-[1.6rem] tabular-nums text-gold-light lg:gap-4 lg:text-4xl">{formatBRL(plan.price)} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default ClubBand;
