import StoreIcon from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";
import { whatsappUrl } from "@/lib/storeInfo";

const tileClass = "flex min-h-[5.25rem] items-center gap-3 rounded-2xl bg-cream-300 p-3 text-left font-body leading-tight text-brown transition-colors hover:bg-cream-400 active:scale-[0.98]";

/** The two ways of asking a person, or almost: the Tião answers now, the team in working hours. */
const HelpTiles = ({ message, className = "" }: { message: string; className?: string }) => (
  <div className={`grid grid-cols-2 gap-2.5 ${className}`}>
    <button type="button" onClick={openTiao} className={tileClass}>
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-brown-deep"><TiaoPose pose="rosto" size={56} className="h-full w-full object-cover" /></span>
      <span className="text-[0.9375rem]"><strong className="block text-base font-semibold text-brown-dark">Tião</strong> responde agora</span>
    </button>
    <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer" className={tileClass}>
      <StoreIcon name="conversa" className="h-14 w-14" />
      <span className="text-[0.9375rem]"><strong className="block text-base font-semibold text-brown-dark">WhatsApp</strong> com a equipe</span>
    </a>
  </div>
);

export default HelpTiles;
