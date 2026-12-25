import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import TiaoPose from "@/components/tiao/TiaoPose";
import { CLUB_PLANS, cupsPerMonth } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";

const ClubSection = () => (
  <section className="bg-brown-deep text-cream-100">
    <div className="container mx-auto grid items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
      <div className="relative">
        <img
          src="/images/loja/clube-caixa-1080.webp"
          srcSet="/images/loja/clube-caixa-640.webp 640w, /images/loja/clube-caixa-1080.webp 1080w, /images/loja/clube-caixa-1600.webp 1600w"
          sizes="(max-width: 1024px) 100vw, 50vw"
          width={1080}
          height={810}
          loading="lazy"
          decoding="async"
          alt="Caixa do Clube La Regence aberta, com dois pacotes de café de 250 g"
          className="aspect-[4/3] w-full rounded-2xl object-cover"
        />
        <TiaoPose pose="entrega" size={132} className="absolute -bottom-7 right-2 lg:-bottom-9 lg:-right-6" />
      </div>
      <div>
        <h2 className="font-display text-3xl font-semibold text-white lg:text-5xl">Todo mês, o café chega antes de acabar</h2>
        <p className="mt-4 max-w-md font-body text-base leading-relaxed text-cream-300">
          Você escolhe a quantidade e a moagem. A gente separa, envia e o frete é por nossa conta. Cancele quando quiser.
        </p>
        <ul className="mt-7 divide-y divide-white/15 border-y border-white/15">
          {CLUB_PLANS.map((plan) => (
            <li key={plan.tipo}>
              <Link to={`/assinatura?plano=${plan.tipo}#planos`} className="group flex min-h-16 items-center justify-between gap-4 py-3 transition-colors hover:text-gold-light">
                <span className="font-body leading-snug">
                  <span className="block font-display text-lg font-semibold">{plan.label}</span>
                  <span className="text-sm text-cream-500">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g, cerca de {cupsPerMonth(plan)} xícaras</span>
                </span>
                <span className="flex items-center gap-3 whitespace-nowrap font-body text-lg font-semibold tabular-nums">
                  {formatBRL(plan.price)} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Button asChild size="lg" className="mt-8 min-h-[3.25rem] w-full bg-gold px-7 text-base font-semibold text-brown-deep hover:bg-gold-light sm:w-auto">
          <Link to="/assinatura">Montar minha assinatura <ArrowRight /></Link>
        </Button>
      </div>
    </div>
  </section>
);

export default ClubSection;
