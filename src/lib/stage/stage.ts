import {
  AmbientLight, DirectionalLight, MathUtils, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderer, type Object3D, type Texture,
} from "three";
import type { StageFrame, StageRoom } from "./layout";
import { studio } from "./light";
import { Spring, frameTime, paceWatch } from "./spring";
import { LENS, floorUnder, sharpness, viewOf } from "./view";

const TAU = Math.PI * 2;
/** How long the subject sways after the last touch, in milliseconds. */
export const SWAY_FOR = 16_000;

export async function paint(address: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(address);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
/** A picture that is not seen, only measured. */
export const measure = (address: string): Promise<Texture> => new TextureLoader().loadAsync(address);

/**
 * The foil of a pack: its painted sheet, and how its surface answers to the light (`scripts/stage/paint.py`): the creases in red, how rough it is in
 * green, and in blue where the ink is metal, so the gold shines as the pack turns and the dark foil does not.
 */
export const foilOf = (art: Texture, surface: Texture) => new MeshStandardMaterial({
  map: art, bumpMap: surface, bumpScale: 5, roughnessMap: surface, metalnessMap: surface, roughness: 1, metalness: 1, color: 0xd6d6d6, envMapIntensity: 0.64,
  // Part of the paint shines by itself, so the pack keeps the colors of the real one in any light.
  emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.46,
});

/** Where the shadows of a stage fall: how far from the middle, in heights of a pack, and their color on that ground. */
export interface Shade { reach: number; color: number; opacity: number }

/**
 * A small stage: light, camera, the finger that turns what is on it, and a drawing loop that sleeps when nothing moves.
 * What stands on it, and what each choice does there, is written by `PackScene` and `BoxScene`.
 */
export abstract class Stage<Choice> {
  protected renderer: WebGLRenderer;
  protected scene = new Scene();
  protected camera = new PerspectiveCamera(LENS, 1, 0.1, 40);
  protected turn = new Spring(0, 0, 46, 9);
  protected nod = new Spring(0, 0, 60, 13);
  protected half = new Spring(1, 1, 60, 14);
  protected key = new DirectionalLight(0xfff0dc, 1.1);
  /** Where the color ends at the right: the long shadow of a pack stays on its table. */
  private edge = new Vector4(-1, 0, 0, 99);
  protected clean: (() => void)[] = [];
  protected dead = false;
  /** How much the subject follows the mouse. */
  protected curious = 0.42;
  /** How high the camera looks from: the sine of its angle. */
  protected rise = 0.19;
  private held = false;
  protected frameBox: StageFrame = { width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1 };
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

  protected constructor(canvas: HTMLCanvasElement, cafe: Texture, onSlow: () => void) {
    this.pace = paceWatch(onSlow);
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0, 0);
    const environment = studio(this.renderer, cafe);
    this.scene.environment = environment.texture;
    this.key.position.set(-1.6, 2.4, 3);
    this.scene.add(this.key, new AmbientLight(0xffffff, 0.24));
    this.clean.push(() => { environment.dispose(); cafe.dispose(); });
  }

  /** One lamp, high at the left as the window of the photos, throws the shadows of everything on everything. */
  protected cast({ reach, color, opacity }: Shade) {
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.key.intensity = 1.9;
    this.key.position.set(-1.5, 3.1, 2.7);
    this.key.castShadow = true;
    const { shadow } = this.key;
    shadow.mapSize.setScalar(1024);
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach * 0.9, near: 0.5, far: 8 });
    shadow.radius = 5;
    shadow.bias = -0.0006;
    shadow.normalBias = 0.012;
    const material = new ShadowMaterial({ color, opacity });
    // WHY by hand: this material knows no clipping planes, and a shadow with the same strength until its end looks cut out of paper.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uEdge = { value: this.edge };
      shader.vertexShader = `varying vec3 vFloor;\n${shader.vertexShader}`.replace("#include <fog_vertex>", "#include <fog_vertex>\n\tvFloor = (modelMatrix * vec4(position, 1.0)).xyz;");
      shader.fragmentShader = `varying vec3 vFloor;\nuniform vec4 uEdge;\n${shader.fragmentShader}`.replace(
        "opacity * ( 1.0 - getShadowMask() )",
        "opacity * (1.0 - getShadowMask()) * (1.0 - smoothstep(0.3, 1.15, length(vFloor.xz))) * step(0.0, dot(uEdge.xyz, vFloor) + uEdge.w)",
      );
    };
    const floor = new Mesh(new PlaneGeometry(6, 6).rotateX(-Math.PI / 2), material);
    floor.receiveShadow = true;
    floor.renderOrder = -4;
    this.scene.add(floor);
    this.clean.push(() => { floor.geometry.dispose(); floor.material.dispose(); shadow.dispose(); });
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
    this.renderer.setPixelRatio(sharpness(frame.width, frame.height, density));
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

  private point() {
    const { width, height, left, top } = this.frameBox;
    const view = viewOf(this.frameBox, this.room(), this.half.value, this.rise);
    this.camera.aspect = view.width / view.height;
    this.camera.position.set(0, view.y, view.z);
    this.camera.lookAt(0, view.middle, 0);
    this.camera.setViewOffset(view.width, view.height, -left * width, -top * height, width, height);
    this.camera.updateProjectionMatrix();
    const end = this.frameBox.color?.right ?? 1;
    const under = end < 1 ? floorUnder(view, this.frameBox, end * width, height) : null;
    if (!under) { this.edge.set(-1, 0, 0, 99); return; }
    // The line where the color ends goes up the screen, and a tilted camera does not see it as a vertical wall.
    const above = new Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).add(this.camera.position);
    const { normal, constant } = new Plane().setFromCoplanarPoints(above, new Vector3(under.x, 0, under.z), this.camera.position);
    const side = Math.sign(constant) || 1;
    this.edge.set(normal.x * side, normal.y * side, normal.z * side, constant * side);
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.request);
    this.clean.forEach((run) => run());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
