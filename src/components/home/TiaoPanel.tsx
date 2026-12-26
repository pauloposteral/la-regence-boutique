import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";

const HELPS: { icon: StoreIconName; text: string }[] = [
  { icon: "xicara", text: "Qual café combina comigo?" },
  { icon: "entrega", text: "Quanto fica o frete?" },
  { icon: "caixa", text: "Cadê o meu pedido?" },
];

/** The guide of the store. The whole panel calls him. */
const TiaoPanel = () => (
  <button type="button" onClick={openTiao} className="group relative flex h-full w-full flex-col overflow-hidden bg-marigold p-4 text-left lg:p-7">
    <span className="type-page block text-plum lg:!text-[4.25rem]">Pergunte <span className="block text-cherry">ao Tião</span></span>
    <span className="relative z-10 mt-4 grid gap-1 lg:mt-3">
      {HELPS.map(({ icon, text }) => (
        <span key={icon} className="flex items-center gap-3 font-body text-[17px] font-medium text-plum lg:text-lg"><StoreIcon name={icon} className="h-12 w-12 lg:h-14 lg:w-14" /> {text}</span>
      ))}
    </span>
    <TiaoPose pose="oi" size={320} className="absolute bottom-0 right-0 h-[45%] w-auto mid:h-[41%] max-[359px]:h-[36%] lg:h-auto transition-transform duration-300 motion-safe:group-hover:-translate-y-1 lg:w-[52%]" />
  </button>
);

export default TiaoPanel;
