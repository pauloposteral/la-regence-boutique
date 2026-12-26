import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { BeanRain, TUMBLE, bringBeans, ledgesIn } from "@/lib/beanRain";
import { calm, savesData } from "@/lib/motion";

export interface BeanFallHandle {
  /** Drops beans from a point of this layer, in pixels. Without a point they come from the top. */
  drop: (count: number, from?: { x: number; y: number }) => void;
}

/** Coffee beans with weight: they fall, turn, and bounce on whatever carries `data-ledge` in the same frame. */
const BeanFall = forwardRef<BeanFallHandle, { className?: string }>(({ className }, handle) => {
  const layer = useRef<HTMLCanvasElement>(null);
  const rain = useRef<BeanRain | null>(null);

  useEffect(() => {
    // WHY ahead: the first beans fall with the film, and the touch of the customer has no time to wait for a picture.
    if (!calm() && !savesData()) bringBeans().catch(() => undefined);
    return () => { rain.current?.stop(); rain.current = null; };
  }, []);

  useImperativeHandle(handle, () => ({
    drop: (count, from) => {
      const canvas = layer.current;
      if (!canvas || calm() || document.hidden) return;
      const box = canvas.getBoundingClientRect();
      if (box.width === 0) return;
      rain.current ??= new BeanRain(canvas);
      rain.current.add(Array.from({ length: count }, (_, i) => ({
        x: from ? from.x + (Math.random() - 0.5) * 24 : box.width * (0.12 + Math.random() * 0.76),
        y: from ? from.y : -20 - Math.random() * box.height * 0.5,
        vx: (Math.random() - 0.5) * (from ? 420 : 90), vy: from ? -260 - Math.random() * 320 : 0,
        angle: Math.random() * 6.28, spin: (Math.random() - 0.5) * 8, roll: Math.random(), rolling: (Math.random() - 0.5) * 3, size: 26 + Math.random() * 16, skin: i % TUMBLE.beans, age: 0, wait: 0,
      })), ledgesIn(canvas.parentElement ?? document, box));
    },
  }), []);

  return <canvas ref={layer} aria-hidden="true" className={className ?? "pointer-events-none absolute inset-0 h-full w-full"} />;
});
BeanFall.displayName = "BeanFall";

export default BeanFall;
