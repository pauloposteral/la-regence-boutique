import { Button } from "@/components/ui/button";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";

/** The guide of the store, where doubt usually starts: after the prices, before the footer. */
const TiaoInvite = () => (
  <section className="bg-background py-12 lg:py-20">
    <div className="mx-auto flex max-w-[90rem] items-center gap-4 px-5 lg:justify-center lg:gap-14 lg:px-[4.5vw]">
      <TiaoPose pose="oi" size={132} className="h-auto w-[7.5rem] lg:w-56" />
      <div>
        <h2 className="font-display text-3xl leading-[1.05] text-brown-dark lg:text-6xl">Ficou na dúvida?</h2>
        <p className="mt-2 max-w-[34ch] font-body text-[17px] leading-snug text-brown lg:mt-4 lg:text-xl">O Tião indica o café, calcula o frete e acha o seu pedido.</p>
        <Button type="button" onClick={openTiao} className="mt-4 lg:mt-7">Falar com o Tião</Button>
      </div>
    </div>
  </section>
);

export default TiaoInvite;
