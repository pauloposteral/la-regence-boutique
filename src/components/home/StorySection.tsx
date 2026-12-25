import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { STORE } from "@/lib/storeInfo";

const StorySection = () => (
  <section className="bg-cream-100 py-16 lg:py-24">
    <div className="container mx-auto grid items-center gap-10 px-5 lg:grid-cols-[5fr_6fr] lg:gap-20 lg:px-8">
      <img
        src="/images/loja/torrefacao-800.webp"
        srcSet="/images/loja/torrefacao-480.webp 480w, /images/loja/torrefacao-800.webp 800w, /images/loja/torrefacao-1200.webp 1200w"
        sizes="(max-width: 1024px) 100vw, 45vw"
        width={800}
        height={1000}
        loading="lazy"
        decoding="async"
        alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence"
        className="aspect-[4/5] w-full rounded-2xl object-cover"
      />
      <div>
        <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-5xl">Quem torra é quem serve</h2>
        <p className="mt-5 max-w-prose font-body text-base leading-relaxed text-brown lg:text-lg">
          A La Regence abriu as portas em {STORE.foundedYear}, em Andradina, no interior de São Paulo. Hoje a cafeteria tem a própria torrefação, e o café
          que sai da máquina no balcão é o mesmo que vai no pacote para a sua casa.
        </p>
        <p className="mt-4 max-w-prose font-body text-base leading-relaxed text-brown lg:text-lg">
          Quem acompanha cada torra é o mestre de torra Paulo Posteral, com mais de 20 anos de café.
        </p>
        <Link to="/sobre" className="mt-6 inline-flex min-h-11 items-center gap-2 font-body text-base font-medium text-gold-ink hover:underline">
          Conheça a nossa história <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  </section>
);

export default StorySection;
