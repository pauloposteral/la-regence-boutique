/** Beans with weight, on a flat canvas: painted at Higgsfield and turned once in three dimensions (`scripts/stage/tumble`), so a phone only copies pictures. */

/** The painted beans while they turn: one row for each bean, one picture for each step of the turn. */
export const TUMBLE = { sheet: "/images/palco/graos-no-ar-v3.webp", size: 112, steps: 16, beans: 3 } as const;

const GRAVITY = 1900;
const BOUNCE = 0.42;
export const MAX_BEANS = 80;
const LIFE_SECONDS = 5;

export interface RainBean { x: number; y: number; vx: number; vy: number; /** On the screen, in radians. */ angle: number; spin: number; /** Around itself, in turns. */ roll: number; rolling: number; size: number; skin: number; age: number; /** Seconds until it appears. */ wait: number }
export interface Ledge { left: number; right: number; top: number }

let painted: Promise<HTMLImageElement> | null = null;
/** Brings the painted beans. A failure is tried again the next time: without them nothing falls, and nothing is missing. */
export function bringBeans(): Promise<HTMLImageElement> {
  painted ??= new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => { painted = null; fail(new Error("the painted beans did not come")); };
    image.src = TUMBLE.sheet;
  });
  return painted;
}

/** One moment of a bean. Returns false when it is gone. */
export function moveBean(bean: RainBean, ledges: readonly Ledge[], floor: number, dt: number): boolean {
  if (bean.wait > 0) { bean.wait -= dt; return true; }
  const foot = bean.y + bean.size * 0.3;
  bean.age += dt; bean.vy += GRAVITY * dt; bean.x += bean.vx * dt; bean.y += bean.vy * dt;
  bean.angle += bean.spin * dt; bean.roll += bean.rolling * dt;
  const under = bean.y + bean.size * 0.3;
  const ledge = bean.vy > 0 ? ledges.find(({ left, right, top }) => bean.x > left && bean.x < right && foot <= top + 2 && under >= top) : undefined;
  if (ledge) {
    bean.y = ledge.top - bean.size * 0.3;
    bean.vy *= -BOUNCE;
    // It never stops on the edge: it rolls to the nearer side and falls.
    const side = bean.x > (ledge.left + ledge.right) / 2 ? 1 : -1;
    bean.vx = bean.vx * 0.7 + side * (30 + Math.random() * 60);
    bean.spin = bean.vx / 9;
    bean.rolling = bean.vx / 60;
  }
  return bean.age < LIFE_SECONDS && bean.y < floor + bean.size;
}

/** Draws beans until the last one is gone. The canvas only works while there is one in the air. */
export class BeanRain {
  private beans: RainBean[] = [];
  private frame = 0;
  private stopped = false;
  constructor(private canvas: HTMLCanvasElement, private onEmpty: () => void = () => undefined) {}

  get room() { return MAX_BEANS - this.beans.length; }

  add(beans: readonly RainBean[], ledges: readonly Ledge[]) {
    const box = this.canvas.getBoundingClientRect();
    if (box.width === 0) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = box.width * density;
    this.canvas.height = box.height * density;
    this.beans.push(...beans.slice(0, this.room));
    bringBeans().then((sheet) => { if (!this.stopped) this.run(sheet, ledges, box, density); }, () => this.end());
  }

  private run(sheet: HTMLImageElement, ledges: readonly Ledge[], { width, height }: DOMRect, density: number) {
    const pen = this.canvas.getContext("2d");
    if (!pen) return;
    cancelAnimationFrame(this.frame);
    let before = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0, now - before) / 1000);
      before = now;
      pen.setTransform(density, 0, 0, density, 0, 0);
      pen.clearRect(0, 0, width, height);
      this.beans = this.beans.filter((bean) => moveBean(bean, ledges, height, dt));
      for (const bean of this.beans) {
        if (bean.wait > 0) continue;
        const { size, steps } = TUMBLE;
        const picture = ((Math.floor(bean.roll * steps) % steps) + steps) % steps;
        pen.save();
        pen.globalAlpha = Math.min(1, (LIFE_SECONDS - bean.age) * 2.5);
        pen.translate(bean.x, bean.y); pen.rotate(bean.angle);
        pen.drawImage(sheet, picture * size, bean.skin * size, size, size, -bean.size / 2, -bean.size / 2, bean.size, bean.size);
        pen.restore();
      }
      if (this.beans.length > 0) this.frame = requestAnimationFrame(step); else this.end();
    };
    this.frame = requestAnimationFrame(step);
  }

  private end() { this.beans = []; this.onEmpty(); }
  stop() { this.stopped = true; cancelAnimationFrame(this.frame); }
}

/** What stops a bean inside `scope`, measured from the corner of the canvas. */
export function ledgesIn(scope: ParentNode, box: DOMRect): Ledge[] {
  return Array.from(scope.querySelectorAll("[data-ledge]"), (element) => {
    const edge = element.getBoundingClientRect();
    return { left: edge.left - box.left, right: edge.right - box.left, top: edge.top - box.top };
  });
}
