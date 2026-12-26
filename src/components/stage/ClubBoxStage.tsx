import { useMemo } from "react";
import type { Grind } from "@/lib/grind";
import type { BoxChoice } from "@/lib/stage/box";
import { isClubKind } from "@/lib/stage/layout";
import { useStage, type OpenStage } from "./useStage";

interface ClubBoxStageProps {
  packs: number;
  /** The coffee that comes every month; null for the surprise. */
  slug: string | null;
  grind: Grind | null;
}

const openBox: OpenStage<BoxChoice> = async (canvas, leave) => (await import("@/lib/stage/box")).BoxScene.open(canvas, leave);

/** The box of the club in three dimensions, over its photo: it opens and receives the packs of the plan. A coffee without art in 3D keeps the photo. */
const ClubBoxStage = ({ packs, slug, grind }: ClubBoxStageProps) => {
  const coffee = slug !== null && isClubKind(slug) ? slug : null;
  const known = slug === null || coffee !== null;
  const place = useStage(known ? openBox : null, useMemo(() => ({ packs, coffee, grind }), [packs, coffee, grind]));
  return <div ref={place} aria-hidden="true" data-club-stage className="pack-place" />;
};

export default ClubBoxStage;
