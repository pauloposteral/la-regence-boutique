import { useEffect, useRef, type RefObject } from "react";
import { calm, savesData } from "@/lib/motion";
import type { Stage } from "@/lib/stage/stage";

/** What a scene in three dimensions gives to the page. */
export type Staged<Choice> = Pick<Stage<Choice>, "show" | "resize" | "drag" | "look" | "release" | "tap" | "hits" | "setVisible" | "dispose">;
/** Brings the code of the scene and builds it. It calls `leave` when this device draws it too slowly. */
export type OpenStage<Choice> = (canvas: HTMLCanvasElement, leave: () => void) => Promise<Staged<Choice>>;

/** Time for the page to finish arriving (and for the pack that flies into the window to land) before the stage is built. */
const AFTER_ARRIVING = 700;
/** Until here a finger is touching the pack, and not turning it. */
const TOUCH = 7;

/** Three dimensions only where they run well: a slow stage would be worse than the photo that is already there. */
function canStage(): boolean {
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  return !calm() && !savesData() && (deviceMemory ?? 8) > 2 && [window.WebGL2RenderingContext, window.ResizeObserver, window.IntersectionObserver].every((part) => typeof part === "function");
}

/**
 * Puts a scene in three dimensions over the photo that is the parent of the returned place: it turns under the finger, and what the customer chooses happens there.
 * It draws over the whole `[data-stage]` around it, so nothing that falls or jumps is cut. A `[data-air]` inside it takes the drawing past the color of the
 * stage: the pack is taller than its panel and the beans roll out of it. Its value is how many pixels, from the left, have words under the panel;
 * the words on the panel itself carry `[data-keep]`, and the ones at its side, on the computer, `[data-keep="beside"]`.
 * WHY the photo stays under it: it loads first, screen readers read it, it flies to the cart, and it is what remains if the 3D fails.
 * `open` (null: only the photo) and `choice` must keep their identity while nothing changes.
 */
export function useStage<Choice>(open: OpenStage<Choice> | null, choice: Choice): RefObject<HTMLDivElement> {
  const place = useRef<HTMLDivElement>(null);
  const scene = useRef<Staged<Choice> | null>(null);
  const latest = useRef(choice);

  useEffect(() => {
    latest.current = choice;
    scene.current?.show(choice);
  }, [choice]);

  useEffect(() => {
    const box = place.current;
    const ground = box?.closest<HTMLElement>("[data-stage]");
    const photo = box?.parentElement;
    if (!box || !ground || !photo || !open || !canStage()) return;

    let gone = false;
    let timer = 0;
    let picture: HTMLCanvasElement | null = null;
    let stage: Staged<Choice> | null = null;

    const sheet = ground.closest<HTMLElement>("[data-sheet]") ?? ground;
    const air = ground.querySelector<HTMLElement>("[data-air]") ?? ground;
    const fit = () => {
      if (!picture) return;
      const [all, own, color] = [air, box, ground].map((element) => element.getBoundingClientRect());
      if (!all.width || !all.height || !own.width || !own.height) return;
      const beside = all.right > color.right + 1;
      Object.assign(picture.style, { left: `${all.x - own.x}px`, top: `${all.y - own.y}px`, width: `${all.width}px`, height: `${all.height}px` });
      stage?.resize({
        width: Math.round(all.width), height: Math.round(all.height),
        left: (own.x - all.x) / all.width, top: (own.y - all.y) / all.height, right: (own.right - all.x) / all.width, bottom: (own.bottom - all.y) / all.height,
        ...(air !== ground && { color: { right: Math.min(1, (color.right - all.x) / all.width), bottom: Math.min(1, (color.bottom - all.y) / all.height) }, words: Number(air.dataset.air) / all.width }),
        keep: Array.from(sheet.querySelectorAll<HTMLElement>(beside ? "[data-keep]" : "[data-keep='']"), (words) => {
          const at = words.getBoundingClientRect();
          return { left: (at.x - all.x) / all.width, top: (at.y - all.y) / all.height, right: (at.right - all.x) / all.width, bottom: (at.bottom - all.y) / all.height };
        }),
      }, window.devicePixelRatio);
    };
    const leave = () => {
      photo.removeAttribute("data-staged");
      stage?.dispose();
      picture?.remove();
      stage = picture = scene.current = null;
    };
    const build = async () => {
      try {
        picture = document.createElement("canvas");
        box.append(picture);
        // The phone takes the drawing back when it is short of memory: the photo returns.
        picture.addEventListener("webglcontextlost", leave);
        const built = await open(picture, leave);
        if (gone) { built.dispose(); return; }
        stage = scene.current = built;
        fit();
        built.show(latest.current);
        photo.setAttribute("data-staged", "");
      } catch (error) {
        console.error("[palco] o 3D não abriu, fica a foto", error);
        leave();
      }
    };

    let asked = false;
    const watch = new IntersectionObserver(([entry]) => {
      stage?.setVisible(entry.isIntersecting);
      clearTimeout(timer);
      if (entry.isIntersecting && !asked) timer = window.setTimeout(() => { asked = true; void build(); }, AFTER_ARRIVING);
    });
    watch.observe(box);
    const size = new ResizeObserver(fit);
    size.observe(ground);
    if (air !== ground) size.observe(air);
    size.observe(box);

    let start: { x: number; y: number; id: number } | null = null;
    let last = { x: 0, y: 0 };
    let turning = false;
    const down = (event: PointerEvent) => {
      if (!stage || event.button !== 0) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
      last = start;
      turning = false;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== start?.id) return;
      if (!turning && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TOUCH) { turning = true; box.setPointerCapture(event.pointerId); }
      if (!turning) return;
      stage?.drag((event.clientX - last.x) / box.clientWidth, (event.clientY - last.y) / box.clientHeight);
      last = { x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== start?.id) return;
      start = null;
      if (turning) stage?.release();
      else if (event.type === "pointerup" && picture) {
        const all = picture.getBoundingClientRect();
        if (stage?.hits((event.clientX - all.x) / all.width, (event.clientY - all.y) / all.height)) stage.tap();
      }
    };
    const look = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || start) return;
      const all = ground.getBoundingClientRect();
      stage?.look(((event.clientX - all.x) / all.width - 0.5) * 2, ((event.clientY - all.y) / all.height - 0.5) * 2);
    };
    const away = (event: PointerEvent) => { if (event.pointerType === "mouse" && !start) stage?.release(); };
    const listening = new AbortController();
    const { signal } = listening;
    box.addEventListener("pointerdown", down, { signal });
    box.addEventListener("pointermove", move, { signal });
    box.addEventListener("pointerup", up, { signal });
    box.addEventListener("pointercancel", up, { signal });
    ground.addEventListener("pointermove", look, { signal });
    ground.addEventListener("pointerleave", away, { signal });

    return () => {
      gone = true;
      clearTimeout(timer);
      watch.disconnect();
      size.disconnect();
      listening.abort();
      leave();
    };
  }, [open]);

  return place;
}
