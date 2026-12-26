import { useMemo } from "react";
import type { Grind } from "@/lib/grind";
import { stagePack } from "@/lib/stage/layout";
import type { StageChoice } from "@/lib/stage/scene";
import { useStage, type OpenStage } from "./useStage";

interface PackStageProps {
  slug: string;
  packs: number;
  grind: Grind | null;
}

/** The coffee in three dimensions, over its photo. It fills its parent, where the photo is. */
const PackStage = ({ slug, packs, grind }: PackStageProps) => {
  const pack = stagePack(slug);
  const open = useMemo<OpenStage<StageChoice> | null>(() => pack && (async (canvas, leave) => (await import("@/lib/stage/scene")).PackScene.open(canvas, pack, leave)), [pack]);
  const place = useStage(open, useMemo(() => ({ packs, grind }), [packs, grind]));
  return pack ? <div ref={place} aria-hidden="true" data-pack-stage className="pack-place" /> : null;
};

export default PackStage;
