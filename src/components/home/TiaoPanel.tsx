import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";

const HELPS: { icon: StoreIconName; text: string }[] = [
  { icon: "xicara", text: "Indica o café" },
  { icon: "entrega", text: "Calcula o frete" },
  { icon: "caixa", text: "Acha o seu pedido" },
];

/** The guide of the store. The whole panel calls him. */
const TiaoPanel = () => (
  <button type="button" onClick={openTiao} className="group relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-cream-300 p-4 text-left ring-1 ring-inset ring-cream-500 transition-colors hover:bg-cream-400 lg:p-7">
    <span className="beans block font-display text-[2.6rem] leading-[0.94] text-brown-dark lg:text-[3.1rem]">Pergunte <span className="block text-gold-ink">ao Tião</span></span>
    <span className="relative z-10 mt-4 grid gap-1 lg:mt-3">
      {HELPS.map(({ icon, text }) => (
        <span key={icon} className="flex items-center gap-3 font-body text-[17px] font-medium text-brown-dark lg:text-lg"><StoreIcon name={icon} className="h-12 w-12 lg:h-14 lg:w-14" /> {text}</span>
      ))}
    </span>
    <TiaoPose pose="oi" size={320} className="absolute -bottom-3 -right-4 h-auto w-[72%] transition-transform duration-300 motion-safe:group-hover:-translate-y-1 lg:w-[52%]" />
  </button>
);

export default TiaoPanel;
