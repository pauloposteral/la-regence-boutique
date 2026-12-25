import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";

/**
 * First screen of the store. WHY <picture>: the phone gets its own framing, with the packs above the
 * words; `index.html` preloads the same two sets, so there is a single download.
 */
const HeroSection = () => (
  <section className="relative overflow-hidden bg-brown-deep lg:flex lg:min-h-[38rem] lg:items-center">
    <div className="relative lg:absolute lg:inset-0">
      <picture>
        <source
          media="(min-width: 1024px)"
          type="image/webp"
          srcSet="/images/loja/hero-desktop-1280.webp 1280w, /images/loja/hero-desktop-1920.webp 1920w, /images/loja/hero-desktop-2400.webp 2400w"
          sizes="100vw"
        />
        <img
          src="/images/loja/hero-mobile-960.webp"
          srcSet="/images/loja/hero-mobile-640.webp 640w, /images/loja/hero-mobile-960.webp 960w, /images/loja/hero-mobile-1290.webp 1290w"
          sizes="100vw"
          width={960}
          height={1201}
          alt="Pacotes de café La Regence de 500 g e 250 g no balcão, ao lado de uma xícara de café"
          fetchPriority="high"
          decoding="async"
          className="h-[min(41svh,calc(100svh-30rem))] min-h-[11rem] w-full object-cover object-[50%_46%] lg:h-full lg:object-center"
        />
      </picture>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-brown-deep to-transparent lg:hidden" aria-hidden="true" />
      <div className="absolute inset-0 hidden bg-gradient-to-r from-brown-deep/90 via-brown-deep/55 to-transparent lg:block" aria-hidden="true" />
    </div>

    <div className="container relative z-10 mx-auto px-5 pb-12 pt-2 lg:px-8 lg:py-20">
      <div className="max-w-xl">
        <h1 className="font-display text-[2.5rem] font-semibold leading-[1.06] text-white sm:text-5xl lg:text-[4.25rem]">
          O café da nossa cafeteria, na sua casa
        </h1>
        <p className="mt-5 max-w-md font-body text-base leading-relaxed text-white/85 lg:text-lg">
          Café especial da nossa torrefação em Andradina, moído do jeito que você prepara e entregue em todo o Brasil.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="min-h-[3.25rem] bg-gold px-7 text-base font-semibold text-brown-deep hover:bg-gold-light">
            <Link to="/assinatura">Receber todo mês <ArrowRight /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="min-h-[3.25rem] border-white/45 bg-transparent px-7 text-base text-white hover:border-white hover:bg-white/10 hover:text-white">
            <Link to="/cafes">Ver os cafés</Link>
          </Button>
        </div>
        <p className="mt-4 font-body text-sm text-white/75">Clube a partir de {formatBRL(CLUB_FROM_PRICE)} por mês, com frete grátis.</p>
      </div>
    </div>
  </section>
);

export default HeroSection;
