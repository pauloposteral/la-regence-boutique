import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { STORE } from "@/lib/storeInfo";

const StorySection = () => (
  <section className="bg-background py-12 lg:py-24">
    <div className="mx-auto max-w-[90rem] items-center px-5 lg:grid lg:grid-cols-2 lg:gap-[6vw] lg:px-[4.5vw]">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-photo">
        <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" className="object-top" />
        <p className="absolute inset-x-4 bottom-4 flex items-center gap-4 rounded-xl bg-background/95 px-5 py-3 lg:inset-x-8 lg:bottom-8 lg:px-8 lg:py-5">
          <span className="font-display text-5xl leading-none text-gold-ink lg:text-7xl">{new Date().getFullYear() - STORE.foundedYear}</span>
          <span className="font-body text-base leading-snug text-brown-dark lg:text-xl">anos servindo café em Andradina</span>
        </p>
      </div>
      <div className="mt-8 lg:mt-0">
        <h2 className="font-display text-[2.5rem] leading-[1.02] text-brown-dark lg:text-7xl">Quem torra <em className="block font-medium text-gold-ink">é quem serve</em></h2>
        <p className="mt-4 max-w-prose font-body text-[17px] leading-relaxed text-brown lg:mt-8 lg:text-xl lg:leading-relaxed">
          O café que sai da máquina no balcão é o mesmo que vai no pacote para a sua casa. Quem acompanha cada torra é o mestre de torra Paulo Posteral.
        </p>
        <Link to="/sobre" className="mt-4 inline-flex min-h-11 items-center gap-2 font-body text-base font-semibold text-gold-ink underline-offset-4 hover:underline lg:mt-6 lg:text-lg">
          Conheça a nossa história <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  </section>
);

export default StorySection;
