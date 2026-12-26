import {
  AmbientLight, Color, DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, MirroredRepeatWrapping, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer, type Texture,
} from "three";
import type { Grind } from "@/lib/grind";
import { Crowd } from "./crowd";
import { bagGeometry, beanGeometry, grainGeometry, moundGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, GRIND_PAINT, MAX_PACKS, MOUNDS, MOUND_DEEP, MOUND_WIDE, beanSpots, dice, groundSpots, moundHeight, moundPlace, packSpots, stageRoom, type StagePack } from "./layout";
import { folds, spotTexture, studio } from "./light";
import { Spring, frameTime, paceWatch } from "./spring";

interface Standing { body: Group; shadow: Mesh; x: Spring; z: Spring; y: Spring; yaw: Spring; press: Spring; here: boolean; wait: number }

export interface StageChoice { packs: number; grind: Grind | null }
/** Where the packs stand inside the canvas, in parts of it: the rest is only room for what falls and jumps. */
export interface StageFrame { width: number; height: number; left: number; top: number; right: number; bottom: number }

const TAU = Math.PI * 2;

async function paint(address: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(address);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Height where a pack is out of the stage. */
const AWAY = 1.9;
/** How long the pack sways after the last touch, in milliseconds. */
const SWAY_FOR = 16_000;

/** The coffee on a small stage: packs that land, turn under the finger, and the same coffee at their feet in the grind that was chosen. */
export class PackScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(24, 1, 0.1, 40);
  private packs: Standing[] = [];
  private beans: Crowd;
  private grains: Crowd;
  private mound: Mesh;
  private powder = new MeshStandardMaterial({ color: 0x3a1d0e, roughness: 1, envMapIntensity: 0.35 });
  private grit = new MeshStandardMaterial({ color: 0x4a2a17, roughness: 0.95, flatShading: true, envMapIntensity: 0.4 });
  private powders = new Map<string, Promise<Texture>>();
  private spill: Mesh;
  private heap = { radius: new Spring(0.1, 0.1, 90, 15), /* Slow: it grows while the grains land on it. */ height: new Spring(0, 0, 24, 9.5) };
  private clean: (() => void)[] = [];
  private turn = new Spring(0, 0, 46, 9);
  private nod = new Spring(0, 0, 60, 13);
  private half: Spring;
  private held = false;
  private frameBox: StageFrame = { width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1 };
  private choice: StageChoice = { packs: 1, grind: null };
  private request = 0;
  private last = 0;
  private lastTouch = 0;
  private visible = true;
  private dead = false;

  static async open(canvas: HTMLCanvasElement, pack: StagePack, onSlow: () => void): Promise<PackScene> {
    const [art, bean] = await Promise.all([paint(pack.texture), paint(BEAN_PAINT)]);
    const stage = new PackScene(canvas, pack, art, bean, paceWatch(onSlow));
    // Everything heavy happens before the pack is shown, or its first movement would be a jump.
    stage.renderer.initTexture(art);
    stage.renderer.initTexture(bean);
    await stage.renderer.compileAsync(stage.scene, stage.camera);
    return stage;
  }

  private constructor(canvas: HTMLCanvasElement, private pack: StagePack, art: Texture, bean: Texture, private pace: (ms: number) => void) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0, 0);
    art.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const environment = studio(this.renderer);
    this.scene.environment = environment.texture;
    const key = new DirectionalLight(0xfff0dc, 1.1);
    key.position.set(-1.6, 2.4, 3);
    this.scene.add(key, new AmbientLight(0xffffff, 0.35));

    const bend = folds();
    const foil = new MeshStandardMaterial({
      map: art, normalMap: bend, normalScale: new Vector2(0.09, 0.09), color: 0xc8c8c8, roughness: 0.33, metalness: 0.42, envMapIntensity: 0.5,
      // Part of the paint shines by itself, so the pack keeps the colors of the real one in any light.
      emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.5,
    });
    const shape = pack.shape === "bag" ? bagGeometry() : pouchGeometry();
    const dark = spotTexture("20,8,2", 0.72);
    const shade = new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, toneMapped: false });
    const floor = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_PACKS; i++) {
      const body = new Group();
      body.add(new Mesh(shape, foil));
      body.visible = false;
      const shadow = new Mesh(floor, shade.clone());
      shadow.renderOrder = -1;
      shadow.visible = false;
      this.scene.add(body, shadow);
      this.packs.push({ body, shadow, x: new Spring(0, 0, 90, 15), z: new Spring(0, 0, 90, 15), y: new Spring(AWAY, AWAY, 60, 13), yaw: new Spring(0, 0, 80, 14), press: new Spring(0, 0, 260, 13), here: false, wait: 0 });
    }

    this.beans = new Crowd(beanGeometry(), new MeshStandardMaterial({ map: bean, color: 0xc6a684, roughness: 0.5, envMapIntensity: 0.42 }), 34);
    this.grains = new Crowd(grainGeometry(), this.grit, 900);
    const tints = new Color();
    const roll = dice(5);
    for (let i = 0; i < 900; i++) this.grains.mesh.setColorAt(i, tints.setScalar(0.45 + roll() ** 2 * 1.5));
    this.mound = new Mesh(moundGeometry((distance) => moundHeight({ radius: 1, height: 1 }, distance)), this.powder);
    this.spill = new Mesh(floor, shade.clone());
    (this.spill.material as MeshBasicMaterial).opacity = pack.lit ? 0.42 : 0.55;
    this.spill.renderOrder = -1;
    this.scene.add(this.beans.mesh, this.grains.mesh, this.mound, this.spill);
    if (pack.lit) {
      const warm = spotTexture("255,222,160", 0.85);
      const pool = new Mesh(floor, new MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false }));
      pool.position.set(pack.width * 0.12, 0.0005, pack.depth * 0.7);
      pool.scale.set(pack.width * 2.7, 1, pack.depth * 3);
      pool.renderOrder = -2;
      this.scene.add(pool);
      this.clean.push(() => { warm.dispose(); pool.material.dispose(); });
    }
    this.half = new Spring(stageRoom(1, pack).half, undefined, 60, 14);

    this.clean.push(() => { shape.dispose(); foil.dispose(); art.dispose(); bean.dispose(); bend.dispose(); dark.dispose(); shade.dispose(); floor.dispose(); environment.dispose(); this.packs.forEach(({ shadow }) => (shadow.material as MeshBasicMaterial).dispose()); });
  }

  /** Puts on the stage what the customer chose. The first time everything arrives; after that only the difference moves. */
  show(choice: StageChoice) {
    const first = !this.packs[0].here;
    const before = this.choice;
    this.choice = choice;
    const spots = packSpots(choice.packs, this.pack);
    let order = 0;
    this.packs.forEach((pack, i) => {
      const spot = spots[i];
      if (spot) {
        [pack.x.target, pack.z.target, pack.yaw.target] = [spot.x, spot.z, spot.yaw];
        if (!pack.here) {
          pack.x.rest(); pack.z.rest(); pack.yaw.rest();
          pack.y.value = first ? 0 : 1.7; pack.y.speed = 0; pack.y.target = 0;
          pack.wait = first ? 0 : 0.07 * order++;
          pack.here = true;
        }
      } else if (pack.here) { pack.here = false; pack.y.target = AWAY; pack.wait = 0; }
    });
    this.half.target = stageRoom(choice.packs, this.pack).half;
    if (first) this.half.rest();
    if (first || before.grind !== choice.grind || before.packs !== choice.packs) this.feet(before, first);
    // Arrives as in the photo it replaces, and swings once: that is how the customer learns that it turns.
    if (first) this.turn.speed = 7;
    this.wake();
  }

  /** The coffee at the foot of the packs. Changing the grind breaks the beans, and the grounds come out of where they were. */
  private feet(before: StageChoice, first: boolean) {
    const { grind, packs } = this.choice;
    const front = packSpots(packs, this.pack)[0].z;
    const ground = grind && grind !== "graos" ? groundSpots(grind, this.pack, packs, front) : [];
    const beans = grind === "graos" || !grind ? beanSpots(this.pack, packs, front) : [];
    const mound = grind && grind !== "graos" ? MOUNDS[grind] : null;
    if (mound) {
      const { x, z } = moundPlace(mound, this.pack, packs, front);
      this.mound.position.set(x, 0, z);
      this.heap.radius.target = mound.radius;
    }
    this.heap.height.target = mound?.height ?? 0;
    if (grind && grind !== "graos") void this.pour(grind);
    if (mound) this.spill.position.set(this.mound.position.x, 0.001, this.mound.position.z);
    else this.spill.position.set(packs > 1 ? 0 : this.pack.width * 0.3, 0.001, front + this.pack.depth / 2 + 0.13);
    const center = this.pack.width * 0.5;
    const fromAbove = first || before.grind === null;
    const breaking = before.grind === "graos" && grind !== "graos";
    const old = beanSpots(this.pack, before.packs, front);
    this.beans.send(beans,
      (i) => fromAbove ? [center * (Math.sin(i * 7.3) * 0.7), 1.1 + (i % 7) * 0.05, front + 0.2] : [ground[i]?.x ?? 0, 0.04, front + 0.2],
      { hop: fromAbove ? 0.02 : 0.16, spread: fromAbove ? 0.5 : 0.18, time: fromAbove ? 0.75 : 0.5 });
    this.grains.send(ground,
      (i) => { const seat = old[i % old.length]; return breaking || !fromAbove ? [seat.x, 0.03, seat.z] : [0, 1.1, front + 0.2]; },
      { hop: 0.2, spread: 0.32, time: 0.55 });
  }

  /** The heap receives the painting of its grind. It comes when it is asked for, and the plain brown waits for it. */
  private async pour(grind: keyof typeof GRIND_PAINT) {
    try {
      const wanted = this.powders.get(grind) ?? paint(GRIND_PAINT[grind]);
      this.powders.set(grind, wanted);
      const map = await wanted;
      if (this.dead || this.choice.grind !== grind) return;
      map.wrapS = map.wrapT = MirroredRepeatWrapping;
      map.repeat.setScalar(MOUNDS[grind].weave);
      const first = !this.powder.map;
      this.powder.map = this.powder.bumpMap = this.grit.map = map;
      this.powder.color.set(0xcfb8a2);
      this.grit.color.set(0xcfb8a2);
      this.powder.bumpScale = 1.4;
      if (first) this.powder.needsUpdate = this.grit.needsUpdate = true;
      this.wake();
    } catch (error) {
      this.powders.delete(grind);
      console.error("[palco] a pintura da moagem não veio, fica a cor lisa", error);
    }
  }

  /** The place for the packs changed: another screen, another size. */
  resize(frame: StageFrame, density: number) {
    this.frameBox = frame;
    this.renderer.setPixelRatio(Math.min(2, density));
    this.renderer.setSize(frame.width, frame.height, false);
    this.wake();
  }

  /** The finger takes the pack: `by` is how much of the width of the stage it went. */
  drag(byX: number, byY: number) {
    this.held = true;
    this.turn.target += byX * 3.4;
    this.nod.target = MathUtils.clamp(this.nod.target + byY * 0.8, -0.16, 0.22);
    this.wake();
  }
  /** The mouse passes near: the pack looks at it. Values from -1 to 1. */
  look(x: number, y: number) {
    if (this.held) return;
    this.turn.target = Math.round(this.turn.value / TAU) * TAU + x * 0.42;
    this.nod.target = y * 0.09;
    this.wake();
  }
  /** The pack goes back to its front by the shortest way, also after a whole turn. */
  release() { this.held = false; this.turn.target = Math.round(this.turn.value / TAU) * TAU; this.nod.target = 0; this.wake(); }

  /** A touch: the pack is pressed and the coffee jumps. */
  tap() {
    this.packs.forEach((pack, i) => { if (pack.here) pack.press.speed = -(i ? 1.2 : 2.4); });
    this.feet(this.choice, false);
    this.wake();
  }

  /** Is there a pack under this point? In parts of the canvas. */
  hits(x: number, y: number): boolean {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    return ray.intersectObjects(this.packs.filter(({ here }) => here).map(({ body }) => body), true).length > 0;
  }

  setVisible(visible: boolean) { this.visible = visible; if (visible) this.wake(); else { cancelAnimationFrame(this.request); this.request = 0; } }

  private springs() { return [this.turn, this.nod, this.half, this.heap.radius, this.heap.height, ...this.packs.flatMap((pack) => [pack.x, pack.y, pack.z, pack.yaw, pack.press])]; }

  private wake() {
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
    const moving = this.beans.moving || this.grains.moving || this.packs.some(({ wait }) => wait > 0) || this.springs().some((spring) => !spring.resting);
    // It keeps swaying for a while after the last touch, and then it rests, and the battery with it.
    if (this.visible && (moving || now - this.lastTouch < SWAY_FOR)) this.request = requestAnimationFrame(this.tick);
  };

  /** One moment of the stage: `dt` in seconds, `now` in milliseconds. */
  advance(dt: number, now: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < steps; i++) {
      this.turn.step(dt / steps); this.nod.step(dt / steps); this.half.step(dt / steps); this.heap.radius.step(dt / steps); this.heap.height.step(dt / steps);
      for (const pack of this.packs) {
        if (pack.wait > 0) { pack.wait -= dt / steps; continue; }
        const falling = pack.here && pack.y.value > 0.002 && pack.y.target === 0;
        pack.x.step(dt / steps); pack.z.step(dt / steps); pack.yaw.step(dt / steps); pack.press.step(dt / steps);
        if (falling) {
          // It falls like a pack of coffee: gravity, one low bounce, and the weight presses it down.
          pack.y.speed -= 9.5 * (dt / steps);
          pack.y.value += pack.y.speed * (dt / steps);
          if (pack.y.value <= 0) { pack.press.speed = Math.min(-0.4, pack.y.speed * 0.55); pack.y.value = 0; pack.y.speed = Math.abs(pack.y.speed) > 1 ? -pack.y.speed * 0.16 : 0; if (pack.y.speed === 0) pack.y.rest(); else pack.y.value = 0.0021; }
        } else if (!pack.here) pack.y.step(dt / steps);
      }
    }
    this.beans.step(dt); this.grains.step(dt);

    const calmDown = MathUtils.smoothstep(SWAY_FOR - (now - this.lastTouch), 0, 1800);
    const sway = this.held ? 0 : Math.sin(now / 1500) * 0.05 * calmDown;
    this.packs.forEach((pack, i) => {
      const { body, shadow } = pack;
      body.visible = pack.here || pack.y.value < 1.8;
      shadow.visible = body.visible;
      if (!body.visible) return;
      const press = pack.press.value;
      body.position.set(pack.x.value, pack.y.value, pack.z.value);
      // Only the one in front turns all the way around. The others lean after it, or they would go through each other.
      body.rotation.set(this.nod.value * (i ? 0.5 : 1), this.pack.rest + pack.yaw.value + (i ? Math.sin(this.turn.value) * 0.55 : this.turn.value) + sway, 0, "YXZ");
      body.scale.set(1 - press * 0.45, 1 + press, 1 - press * 0.45);
      const far = MathUtils.clamp(pack.y.value, 0, 1);
      shadow.position.set(pack.x.value + 0.02, 0.0015 + i * 0.0004, pack.z.value + 0.01);
      shadow.scale.set(this.pack.width * 1.65 * (1 + far * 0.5), 1, this.pack.depth * 2.7 * (1 + far * 0.5));
      shadow.rotation.y = body.rotation.y;
      (shadow.material as MeshBasicMaterial).opacity = (1 - far) * 0.95;
    });
    const { radius, height } = this.heap;
    this.mound.visible = height.value > 0.004;
    this.mound.scale.set(radius.value * MOUND_WIDE, Math.max(0.0001, height.value), radius.value * MOUND_DEEP);
    if (this.mound.visible) this.spill.scale.set(radius.value * 3.6, 1, radius.value * 2.5);
    else this.spill.scale.set(this.pack.width * 2.3, 1, 0.42);
    this.scene.environmentRotation.y = (this.turn.value + sway) * 0.9;
    this.point();
    this.renderer.render(this.scene, this.camera);
  }

  /** The camera holds every pack inside its place, whatever the shape of the screen. */
  private point() {
    const { width, height, left, top, right, bottom } = this.frameBox;
    const [w, h] = [(right - left) * width, (bottom - top) * height];
    const room = stageRoom(this.choice.packs, this.pack);
    const tall = room.top - room.bottom;
    const view = Math.max(tall, (2 * this.half.value * h) / Math.max(1, w));
    this.camera.aspect = w / h;
    const distance = view / 2 / Math.tan(MathUtils.degToRad(this.camera.fov / 2)) + 0.12;
    // On a narrow stage the floor comes up a little, or the air would all be above the packs.
    const middle = room.bottom + view / 2 - (view - tall) * 0.3;
    this.camera.position.set(0, middle + distance * 0.19, distance * 0.982);
    this.camera.lookAt(0, middle, 0);
    this.camera.setViewOffset(w, h, -left * width, -top * height, width, height);
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.request);
    this.clean.forEach((run) => run());
    this.beans.dispose(); this.grains.dispose();
    for (const part of [this.mound, this.spill]) { part.geometry.dispose(); (part.material as MeshStandardMaterial | MeshBasicMaterial).dispose(); }
    this.powders.forEach((texture) => { texture.then((map) => map.dispose()).catch(() => undefined); });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
