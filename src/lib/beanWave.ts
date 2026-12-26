import { BeanRain, TUMBLE, bringBeans, ledgesIn, type RainBean } from "./beanRain";
import { savesData } from "./motion";

/** How long the page takes to be pulled, in seconds (`motion.css`). */
const PULL = 0.52;
const BEANS = 26;

let here = false;
/** Only beans that already came down take part: a change of page waits for nobody. */
export function readyBeans() {
  if (savesData()) return;
  bringBeans().then(() => { here = true; }, () => undefined);
}

/** Where the edge of the new page is, from 0 to 1 of the width, at a part of the movement. It is the curve of `page-pull`: slow, then fast, then slow. */
export const edgeAt = (part: number) => { const t = Math.min(1, Math.max(0, part)); return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; };

/** The beans that the edge of the page brings: each one leaves it at its own moment, thrown the way the page goes. */
export function waveOf(width: number, height: number, back: boolean, chance: () => number = Math.random): RainBean[] {
  return Array.from({ length: BEANS }, (_, i) => {
    const part = 0.12 + (i / BEANS) * 0.78;
    const edge = edgeAt(part) * width;
    // One in seven passes near the eye.
    const size = i % 7 === 3 ? 74 + chance() * 30 : 24 + chance() * 18;
    const way = back ? 1 : -1;
    return {
      x: back ? edge : width - edge, y: height * (0.08 + chance() * 0.72), vx: way * (120 + chance() * 460), vy: -180 - chance() * 460,
      angle: chance() * 6.28, spin: (chance() - 0.5) * 7, roll: chance(), rolling: way * (0.7 + chance() * 1.6), size, skin: i % TUMBLE.beans, age: 0, wait: part * PULL,
    };
  });
}

/** Beans ride the edge of the page that comes in, and fall over it. They are drawn over everything and touch nothing. */
export function releaseWave(back: boolean) {
  if (!here || document.hidden || document.querySelector("[data-bean-wave]")) return;
  const canvas = document.createElement("canvas");
  canvas.dataset.beanWave = "";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const box = canvas.getBoundingClientRect();
  const rain = new BeanRain(canvas, () => canvas.remove());
  if (box.width === 0) { canvas.remove(); return; }
  // The tiles of the new page stop them. They are measured when the page is in its place.
  const beans = waveOf(box.width, box.height, back);
  requestAnimationFrame(() => rain.add(beans, ledgesIn(document, box)));
}
