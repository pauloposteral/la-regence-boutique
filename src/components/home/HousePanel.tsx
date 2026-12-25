import { Link } from "react-router-dom";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { STORE } from "@/lib/storeInfo";

/** Who roasts, on one photo that opens the history of the house. */
const HousePanel = () => (
  <Link to="/sobre" className="group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-3xl bg-brown-deep p-4 text-cream-200 lg:p-7">
    <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" className="-z-20 object-[62%_0%] transition-transform duration-700 motion-safe:group-hover:scale-[1.03]" />
    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-brown-deep via-brown-deep/70 to-transparent" />
    <h2 className="beans font-display text-[2.6rem] leading-[0.94] text-white lg:text-[3.4rem]">Quem torra <em className="block text-gold-light">é quem serve</em></h2>
    <p className="mt-2 max-w-[34ch] font-body text-[17px] leading-snug lg:mt-3 lg:text-xl">{new Date().getFullYear() - STORE.foundedYear} anos servindo café em Andradina. A torra é do mestre Paulo Posteral.</p>
  </Link>
);

export default HousePanel;
