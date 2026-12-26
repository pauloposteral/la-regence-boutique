import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { STORE } from "@/lib/storeInfo";

/** Who roasts, on one photo that opens the history of the house. */
const HousePanel = () => (
  <Link to="/sobre" className="group relative isolate flex h-full flex-col justify-end overflow-hidden bg-brown-deep p-4 text-cream-200 lg:p-7">
    <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" className="-z-20 object-[50%_42%] mid:left-auto mid:aspect-[4/5] mid:w-auto mid:[mask-image:linear-gradient(to_right,transparent,black_30%)] transition-transform duration-700 motion-safe:group-hover:scale-[1.03]" />
    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-brown-deep via-brown-deep/70 to-transparent mid:hidden" />
    <h2 className="type-page max-lg:!text-[min(13vw,6.2svh)] text-white lg:!text-[3.75rem]">Quem torra <em className="block not-italic text-marigold">é quem serve</em></h2>
    <p className="mt-1 max-w-[34ch] font-body text-[17px] leading-snug mid:max-w-[20ch] mid:text-[15px] low:hidden lg:mt-3 lg:text-xl">{new Date().getFullYear() - STORE.foundedYear} anos de balcão em Andradina. Quem cuida da torra é o Paulo Posteral.</p>
  </Link>
);

export default HousePanel;
