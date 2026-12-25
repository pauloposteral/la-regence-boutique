import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { STORE } from "@/lib/storeInfo";

/** The other half of the opening: here the photo changes side. */
const StorySection = () => (
  <section className="lg:grid lg:min-h-[44rem] lg:grid-cols-2">
    <div className="relative aspect-[4/5] max-h-[70svh] w-full overflow-hidden bg-photo lg:order-2 lg:aspect-auto lg:max-h-none">
      <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" className="object-top" />
    </div>
    <div className="flex flex-col justify-center px-5 pb-12 pt-8 lg:px-[4.5vw] lg:py-20">
      <h2 className="font-display text-[2.5rem] leading-none text-brown-dark lg:text-7xl">Quem torra é quem serve</h2>
      <p className="mt-4 max-w-prose font-body text-lg leading-relaxed text-brown lg:mt-7 lg:text-xl lg:leading-relaxed">
        A La Regence abriu em {STORE.foundedYear}, em Andradina, no interior de São Paulo. O café que sai da máquina no balcão é o mesmo que vai no pacote
        para a sua casa, e quem acompanha cada torra é o mestre de torra Paulo Posteral.
      </p>
      <Link to="/sobre" className="mt-4 inline-flex min-h-11 items-center gap-2 self-start font-body text-base font-semibold text-gold-ink underline-offset-4 hover:underline lg:mt-6 lg:text-lg">
        Conheça a nossa história <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </div>
  </section>
);

export default StorySection;
