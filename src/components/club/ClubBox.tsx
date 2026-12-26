import LivePack from "@/components/motion/LivePack";
import ClubBoxStage from "@/components/stage/ClubBoxStage";
import type { Grind } from "@/lib/grind";
import { CLUB_ART } from "@/lib/packArt";

interface ClubBoxProps {
  packs: number;
  /** The coffee that comes every month; null for the surprise. */
  slug: string | null;
  grind: Grind;
  sizes: string;
  /** Its place inside a `[data-stage]`. */
  className: string;
}

/** The box that comes every month, with what was chosen inside it. */
const ClubBox = ({ packs, slug, grind, sizes, className }: ClubBoxProps) => (
  <div className={className}>
    <div className="absolute inset-0">
      <LivePack art={CLUB_ART} piece="scene" alt="Caixa do Clube aberta, com pacotes de café e uma xícara ao lado" eager sizes={sizes} className="object-center" />
      <ClubBoxStage packs={packs} slug={slug} grind={grind} />
    </div>
  </div>
);

export default ClubBox;
