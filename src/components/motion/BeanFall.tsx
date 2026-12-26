import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { calm } from "@/lib/motion";

export interface BeanFallHandle {
  /** Drops beans from a point of this layer, in pixels. Without a point they come from the top. */
  drop: (count: number, from?: { x: number; y: number }) => void;
}

interface Bean { x: number; y: number; vx: number; vy: number; angle: number; spin: number; size: number; skin: number; age: number }
interface Ledge { left: number; right: number; top: number }

const GRAVITY = 1900;
const BOUNCE = 0.42;
const MAX_BEANS = 70;
const LIFE_SECONDS = 5;
/** Paid for once: each bean is the same few drawings, turned. */
const SKINS = [["#9a6238", "#5a2f17", "#2a1208"], ["#7d4a27", "#472411", "#1f0d06"], ["#8a5530", "#512913", "#250f07"]] as const;
const SKIN_PX = 96;

function paintSkin([light, body, edge]: readonly [string, string, string]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SKIN_PX;
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  pen.translate(SKIN_PX / 2, SKIN_PX / 2);
  const shade = pen.createRadialGradient(-12, -14, 3, 0, 0, 44);
  shade.addColorStop(0, light); shade.addColorStop(0.5, body); shade.addColorStop(1, edge);
  // A soft shadow, or a brown bean would vanish over the beans of the film.
  pen.shadowColor = "rgb(12 4 10 / .6)"; pen.shadowBlur = 7; pen.shadowOffsetY = 3;
  pen.fillStyle = shade;
  pen.beginPath(); pen.ellipse(0, 0, 38, 26, 0, 0, Math.PI * 2); pen.fill();
  pen.shadowColor = "transparent";
  // The cut of the bean, a soft S from end to end, with the light on its lower lip.
  const cut = () => { pen.beginPath(); pen.moveTo(-35, 3); pen.bezierCurveTo(-15, -12, 13, 12, 35, -3); };
  pen.lineCap = "round";
  pen.lineWidth = 7; pen.strokeStyle = edge; cut(); pen.stroke();
  pen.translate(0, 3); pen.lineWidth = 1.6; pen.strokeStyle = "rgb(255 214 170 / .38)"; cut(); pen.stroke(); pen.translate(0, -3);
  pen.fillStyle = "rgb(255 232 205 / .3)";
  pen.beginPath(); pen.ellipse(-9, -15, 14, 4.2, -0.18, 0, Math.PI * 2); pen.fill();
  return canvas;
}
let skins: HTMLCanvasElement[] | null = null;

/**
 * Coffee beans with weight: they fall, turn, and bounce on whatever carries `data-ledge` in the same frame.
 * The canvas only works while there is a bean in the air.
 */
const BeanFall = forwardRef<BeanFallHandle, { className?: string }>(({ className }, handle) => {
  const layer = useRef<HTMLCanvasElement>(null);
  const beans = useRef<Bean[]>([]);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useImperativeHandle(handle, () => ({
    drop: (count, from) => {
      const canvas = layer.current;
      const pen = canvas?.getContext("2d");
      if (!canvas || !pen || calm() || document.hidden) return;
      const box = canvas.getBoundingClientRect();
      if (box.width === 0) return;
      const density = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = box.width * density;
      canvas.height = box.height * density;
      skins ??= SKINS.map(paintSkin);
      const drawings = skins;
      const ledges: Ledge[] = Array.from(canvas.parentElement?.querySelectorAll("[data-ledge]") ?? []).map((element) => {
        const edge = element.getBoundingClientRect();
        return { left: edge.left - box.left, right: edge.right - box.left, top: edge.top - box.top };
      });

      for (let i = 0; i < count && beans.current.length < MAX_BEANS; i++) {
        beans.current.push({
          x: from ? from.x + (Math.random() - 0.5) * 24 : box.width * (0.12 + Math.random() * 0.76),
          y: from ? from.y : -20 - Math.random() * box.height * 0.5,
          vx: (Math.random() - 0.5) * (from ? 420 : 90), vy: from ? -260 - Math.random() * 320 : 0,
          angle: Math.random() * 6.28, spin: (Math.random() - 0.5) * 11, size: 21 + Math.random() * 13, skin: i % drawings.length, age: 0,
        });
      }

      cancelAnimationFrame(frame.current);
      let before = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.032, (now - before) / 1000);
        before = now;
        pen.setTransform(density, 0, 0, density, 0, 0);
        pen.clearRect(0, 0, box.width, box.height);
        beans.current = beans.current.filter((bean) => bean.age < LIFE_SECONDS && bean.y < box.height + 40);
        for (const bean of beans.current) {
          const foot = bean.y + bean.size * 0.3;
          bean.age += dt; bean.vy += GRAVITY * dt; bean.x += bean.vx * dt; bean.y += bean.vy * dt; bean.angle += bean.spin * dt;
          const under = bean.y + bean.size * 0.3;
          const ledge = bean.vy > 0 ? ledges.find(({ left, right, top }) => bean.x > left && bean.x < right && foot <= top + 2 && under >= top) : undefined;
          if (ledge) {
            bean.y = ledge.top - bean.size * 0.3;
            bean.vy *= -BOUNCE;
            // It never stops on the edge: it rolls to the nearer side and falls.
            const side = bean.x > (ledge.left + ledge.right) / 2 ? 1 : -1;
            bean.vx = bean.vx * 0.7 + side * (30 + Math.random() * 60);
            bean.spin = bean.vx / 9;
          }
          pen.save();
          pen.globalAlpha = Math.min(1, (LIFE_SECONDS - bean.age) * 2.5);
          pen.translate(bean.x, bean.y); pen.rotate(bean.angle);
          pen.drawImage(drawings[bean.skin], -bean.size / 2, -bean.size / 2, bean.size, bean.size);
          pen.restore();
        }
        if (beans.current.length > 0) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    },
  }), []);

  return <canvas ref={layer} aria-hidden="true" className={className ?? "pointer-events-none absolute inset-0 h-full w-full"} />;
});
BeanFall.displayName = "BeanFall";

export default BeanFall;
