import { SETS } from "@/lib/sets";
import type { Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

/** It fills its parent. The color of the parent is under it, and is what remains without the picture. `wide`: the same picture on every screen. */
const StageSet = ({ tone, wide = false, shade = "side", className }: { tone: Tone; wide?: boolean; /** Where the words are, or null when nothing is written over it. */ shade?: "side" | "above" | null; className?: string }) => {
  const set = SETS[tone];
  if (!set) return null;
  return (
    <picture aria-hidden="true" className={cn("stage-set", shade && `stage-shade-${shade}`, className)} style={{ "--set-shade": set.shade } as React.CSSProperties}>
      {!wide && <source media="(min-width: 1024px)" srcSet={`/images/palco/${set.name}-alto.webp`} />}
      <img src={`/images/palco/${set.name}.webp`} alt="" decoding="async" draggable={false} />
    </picture>
  );
};

export default StageSet;
