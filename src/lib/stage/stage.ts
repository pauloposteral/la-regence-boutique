import {
  AmbientLight, DirectionalLight, MathUtils, MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer, type Object3D, type Texture,
} from "three";
import { studio } from "./light";
import { Spring, frameTime, paceWatch } from "./spring";

/** Where the subject stands inside the canvas, in parts of it: the rest is only room for what falls and jumps. */
export interface StageFrame { width: number; height: number; left: number; top: number; right: number; bottom: number }
/** What the camera has to hold, in heights of a pack: half of the width, and the lowest and the highest point. */
export interface StageRoom { half: number; top: number; bottom: number }

const TAU = Math.PI * 2;
/** How long the subject sways after the last touch, in milliseconds. */
export const SWAY_FOR = 16_000;

export async function paint(address: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(address);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The foil of a pack, with its painted sheet. */
export const foilOf = (art: Texture, bend: Texture) => new MeshStandardMaterial({
  map: art, normalMap: bend, normalScale: new Vector2(0.09, 0.09), color: 0xc8c8c8, roughness: 0.33, metalness: 0.42, envMapIntensity: 0.5,
  // Part of the paint shines by itself, so the pack keeps the colors of the real one in any light.
  emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.5,
});

/**
 * A small stage: light, camera, the finger that turns what is on it, and a drawing loop that sleeps when nothing moves.
 * What stands on it, and what each choice does there, is written by `PackScene` and `BoxScene`.
 */
export abstract class Stage<Choice> {
  protected renderer: WebGLRenderer;
  protected scene = new Scene();
  protected camera = new PerspectiveCamera(24, 1, 0.1, 40);
  protected turn = new Spring(0, 0, 46, 9);
  protected nod = new Spring(0, 0, 60, 13);
  protected half = new Spring(1, 1, 60, 14);
  protected key = new DirectionalLight(0xfff0dc, 1.1);
  protected clean: (() => void)[] = [];
  protected dead = false;
  /** How much the subject follows the mouse. */
  protected curious = 0.42;
  /** How high the camera looks from: the sine of its angle. */
  protected rise = 0.19;
  private held = false;
  private frameBox: StageFrame = { width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1 };
  private request = 0;
  private last = 0;
  private lastTouch = 0;
  private visible = true;
  private pace: (ms: number) => void;

  /** Puts on the stage what the customer chose. The first time everything arrives; after that only the difference moves. */
  abstract show(choice: Choice): void;
  /** A touch. */
  abstract tap(): void;
  /** One small step of everything that has weight. */
  protected abstract step(dt: number): void;
  /** Once per drawing: places everything where its springs say. */
  protected abstract pose(sway: number, dt: number): void;
  protected abstract get busy(): boolean;
  protected abstract springs(): Spring[];
  protected abstract room(): StageRoom;
  /** What answers to the finger. */
  protected abstract solids(): Object3D[];

  protected constructor(canvas: HTMLCanvasElement, onSlow: () => void) {
    this.pace = paceWatch(onSlow);
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0, 0);
    const environment = studio(this.renderer);
    this.scene.environment = environment.texture;
    this.key.position.set(-1.6, 2.4, 3);
    this.scene.add(this.key, new AmbientLight(0xffffff, 0.35));
    this.clean.push(() => environment.dispose());
  }

  /** Everything heavy happens before the subject is shown, or its first movement would be a jump. */
  protected async ready(...textures: Texture[]) {
    for (const texture of textures) {
      texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      this.renderer.initTexture(texture);
      this.clean.push(() => texture.dispose());
    }
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  /** The place on the page changed: another screen, another size. */
  resize(frame: StageFrame, density: number) {
    this.frameBox = frame;
    this.renderer.setPixelRatio(Math.min(2, density));
    this.renderer.setSize(frame.width, frame.height, false);
    this.wake();
  }

  /** The finger takes the subject: `by` is how much of the width of the stage it went. */
  drag(byX: number, byY: number) {
    this.held = true;
    this.turn.target += byX * 3.4;
    this.nod.target = MathUtils.clamp(this.nod.target + byY * 0.8, -0.16, 0.22);
    this.wake();
  }
  /** The mouse passes near: the subject looks at it. Values from -1 to 1. */
  look(x: number, y: number) {
    if (this.held) return;
    this.turn.target = Math.round(this.turn.value / TAU) * TAU + x * this.curious;
    this.nod.target = y * 0.09;
    this.wake();
  }
  /** It goes back to its front by the shortest way, also after a whole turn. */
  release() { this.held = false; this.turn.target = Math.round(this.turn.value / TAU) * TAU; this.nod.target = 0; this.wake(); }

  /** Is there something under this point? In parts of the canvas. */
  hits(x: number, y: number): boolean {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    return ray.intersectObjects(this.solids(), true).length > 0;
  }

  setVisible(visible: boolean) { this.visible = visible; if (visible) this.wake(); else { cancelAnimationFrame(this.request); this.request = 0; } }

  protected wake() {
    this.lastTouch = performance.now();
    if (this.request || !this.visible || this.dead) return;
    this.last = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.request = 0;
    if (this.dead) return;
    this.pace(now - this.last);
    if (this.dead) return;
    this.advance(frameTime(this.last, now), now);
    this.last = now;
    const moving = this.busy || [this.turn, this.nod, this.half, ...this.springs()].some((spring) => !spring.resting);
    // It keeps swaying for a while after the last touch, and then it rests, and the battery with it.
    if (this.visible && (moving || now - this.lastTouch < SWAY_FOR)) this.request = requestAnimationFrame(this.tick);
  };

  /** One moment of the stage: `dt` in seconds, `now` in milliseconds. */
  advance(dt: number, now: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < steps; i++) {
      for (const spring of [this.turn, this.nod, this.half]) spring.step(dt / steps);
      this.step(dt / steps);
    }
    const calmDown = MathUtils.smoothstep(SWAY_FOR - (now - this.lastTouch), 0, 1800);
    const sway = this.held ? 0 : Math.sin(now / 1500) * 0.05 * calmDown;
    this.pose(sway, dt);
    this.scene.environmentRotation.y = (this.turn.value + sway) * 0.9;
    this.point();
    this.renderer.render(this.scene, this.camera);
  }

  /** The camera holds everything inside its place, whatever the shape of the screen. */
  private point() {
    const { width, height, left, top, right, bottom } = this.frameBox;
    const [w, h] = [(right - left) * width, (bottom - top) * height];
    const room = this.room();
    const tall = room.top - room.bottom;
    const view = Math.max(tall, (2 * this.half.value * h) / Math.max(1, w));
    this.camera.aspect = w / h;
    const distance = view / 2 / Math.tan(MathUtils.degToRad(this.camera.fov / 2)) + 0.12;
    // On a narrow stage the floor comes up a little, or the air would all be above the subject.
    const middle = room.bottom + view / 2 - (view - tall) * 0.3;
    this.camera.position.set(0, middle + distance * this.rise, distance * Math.sqrt(1 - this.rise ** 2));
    this.camera.lookAt(0, middle, 0);
    this.camera.setViewOffset(w, h, -left * width, -top * height, width, height);
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.request);
    this.clean.forEach((run) => run());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
