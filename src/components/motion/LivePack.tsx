import { useEffect, useRef, useState, type ComponentProps } from "react";
import PackPhoto from "@/components/product/PackPhoto";
import { calm, hasPointer } from "@/lib/motion";
import { packArt } from "@/lib/packArt";
import { cn } from "@/lib/utils";

interface LivePackProps extends ComponentProps<typeof PackPhoto> {
  /** Place in the row: each pack stands up a moment after the one before. */
  order?: number;
  /** Stands up when its photo arrives. */
  rise?: boolean;
}

const TILT_DEGREES = 11;

/**
 * The pack as an object: it stands up when it arrives, breathes, and light runs over the foil. Under a mouse it turns to face the hand.
 * WHY the light is masked by the photo of the pack: it falls only on the pack, never on the color behind it.
 */
const LivePack = ({ order = 0, rise = false, className, ...pack }: LivePackProps) => {
  const stage = useRef<HTMLSpanElement>(null);
  // WHY: on the first visit the photo comes after the tile. Without waiting, the movement ran on an empty place and the pack just appeared.
  const [here, setHere] = useState(false);
  const known = pack.art ?? (pack.slug ? packArt(pack.slug) : null);
  const foil = known?.[pack.piece ?? "pack"];

  useEffect(() => {
    const element = stage.current;
    if (!element || calm() || !hasPointer()) return;
    const area = element.closest<HTMLElement>("a, article, [data-tilt]") ?? element;
    const turn = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      element.style.setProperty("--turn-y", `${((event.clientX - box.x) / box.width - 0.5) * 2 * TILT_DEGREES}deg`);
      element.style.setProperty("--turn-x", `${(0.5 - (event.clientY - box.y) / box.height) * TILT_DEGREES}deg`);
    };
    const rest = () => { element.style.removeProperty("--turn-x"); element.style.removeProperty("--turn-y"); };
    area.addEventListener("pointermove", turn);
    area.addEventListener("pointerleave", rest);
    return () => { area.removeEventListener("pointermove", turn); area.removeEventListener("pointerleave", rest); };
  }, []);

  return (
    <span ref={stage} className={cn("pack-stage", rise && (here ? "pack-rise" : "pack-waits"), className)} style={{ "--order": order } as React.CSSProperties}>
      <span className="pack-breath">
        <PackPhoto {...pack} onSettled={rise ? () => setHere(true) : undefined} />
        {foil && <span aria-hidden="true" className="pack-foil" style={{ WebkitMaskImage: `url(${foil})`, maskImage: `url(${foil})` }} />}
      </span>
    </span>
  );
};

export default LivePack;
