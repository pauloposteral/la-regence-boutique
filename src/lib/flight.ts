import { calm } from "./motion";

/** The pack in the hand of the customer: it leaves where it was touched and lands where the purchase goes on. */
interface TakeOff { slug?: string; src: string; box: DOMRect; at: number }

let pending: TakeOff | null = null;
/** After this the window that opens has nothing to do with the touch. */
const FRESH_MS = 1500;
const FLIGHT_MS = 520;

/** Remembers the pack inside what was touched. With `slug`, only the place of that coffee receives it. */
export function takeOff(from: Element | null | undefined, slug?: string) {
  const image = from?.querySelector<HTMLImageElement>("img[data-pack]");
  const box = image?.getBoundingClientRect();
  pending = image?.currentSrc && box && box.width > 0 && !calm() ? { slug, src: image.currentSrc, box, at: Date.now() } : null;
}

/** Where `element` will rest once the window that carries it stops sliding. */
function restingBox(element: Element, carrier: Element | null): DOMRect {
  const box = element.getBoundingClientRect();
  if (!carrier) return box;
  const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(carrier).transform);
  return new DOMRect(box.x - m41, box.y - m42, box.width, box.height);
}

/**
 * Flies the remembered pack to `target` and shows the target when it lands.
 * WHY a copy over the page and not a view transition: the window opens with its own movement, and iPhones of before 2024 have none.
 */
export function land(target: HTMLElement | null, carrier: Element | null, slug?: string): boolean {
  const start = pending;
  if (start?.slug !== slug) return false;
  pending = null;
  if (!start || !target || Date.now() - start.at > FRESH_MS || typeof target.animate !== "function" || typeof DOMMatrixReadOnly !== "function") return false;
  const end = restingBox(target, carrier);
  if (end.width === 0 || end.height === 0) return false;

  const copy = document.createElement("img");
  copy.src = start.src;
  copy.alt = "";
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, {
    position: "fixed", left: `${end.x}px`, top: `${end.y}px`, width: `${end.width}px`, height: `${end.height}px`, maxWidth: "none",
    objectFit: "contain", objectPosition: "bottom", zIndex: "70", pointerEvents: "none", transformOrigin: "50% 100%", willChange: "transform",
    filter: "drop-shadow(0 18px 18px rgb(20 8 20 / .35))",
  });
  document.body.append(copy);

  // Both boxes hold the whole pack standing on its foot, so the feet and the heights are what has to match.
  const scale = start.box.height / end.height;
  const x = start.box.x + start.box.width / 2 - (end.x + end.width / 2);
  const y = start.box.bottom - end.bottom;
  const lift = Math.min(90, Math.abs(y) * 0.25 + 30);
  target.style.opacity = "0";
  const flight = copy.animate([
    { transform: `translate(${x}px, ${y}px) scale(${scale})` },
    { transform: `translate(${x * 0.45}px, ${y * 0.45 - lift}px) scale(${(scale + 1) / 2 + 0.06}) rotate(${x > 0 ? 7 : -7}deg)`, offset: 0.5 },
    { transform: "translate(0, 0) scale(1)" },
  ], { duration: FLIGHT_MS, easing: "cubic-bezier(.3,.7,.2,1)", fill: "forwards" });

  const arrive = () => {
    target.style.opacity = "";
    target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished.catch(() => undefined).finally(() => copy.remove());
  };
  flight.finished.then(arrive, arrive);
  return true;
}
