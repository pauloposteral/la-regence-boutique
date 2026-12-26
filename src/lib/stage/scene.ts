import { Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from "three";
import type { Grind } from "@/lib/grind";
import { Coffee } from "./coffee";
import { bagGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, MAX_PACKS, packFoot, packSpots, stageRoom, type StagePack } from "./layout";
import { folds, spotTexture } from "./light";
import { Spring, fall } from "./spring";
import { Stage, foilOf, paint } from "./stage";

interface Standing { body: Group; shadow: Mesh<PlaneGeometry, MeshBasicMaterial>; x: Spring; z: Spring; y: Spring; yaw: Spring; press: Spring; here: boolean; wait: number }

export interface StageChoice { packs: number; grind: Grind | null }

/** Height where a pack is out of the stage. */
const AWAY = 1.9;

/** The coffee on a small stage: packs that land, turn under the finger, and the same coffee at their feet in the grind that was chosen. */
export class PackScene extends Stage<StageChoice> {
  private packs: Standing[] = [];
  private coffee: Coffee;
  private choice: StageChoice = { packs: 1, grind: null };

  static async open(canvas: HTMLCanvasElement, pack: StagePack, onSlow: () => void): Promise<PackScene> {
    const [art, bean] = await Promise.all([paint(pack.texture), paint(BEAN_PAINT)]);
    const stage = new PackScene(canvas, pack, art, bean, onSlow);
    await stage.ready(art, bean);
    return stage;
  }

  private constructor(canvas: HTMLCanvasElement, private pack: StagePack, art: Texture, bean: Texture, onSlow: () => void) {
    super(canvas, onSlow);
    const bend = folds();
    const foil = foilOf(art, bend);
    const shape = pack.shape === "bag" ? bagGeometry() : pouchGeometry();
    const dark = spotTexture("20,8,2", 0.72);
    const floor = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_PACKS; i++) {
      const body = new Group();
      body.add(new Mesh(shape, foil));
      body.visible = false;
      const shadow = new Mesh(floor, new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, toneMapped: false }));
      shadow.renderOrder = -1;
      shadow.visible = false;
      this.scene.add(body, shadow);
      this.packs.push({ body, shadow, x: new Spring(0, 0, 90, 15), z: new Spring(0, 0, 90, 15), y: new Spring(AWAY, AWAY, 60, 13), yaw: new Spring(0, 0, 80, 14), press: new Spring(0, 0, 260, 13), here: false, wait: 0 });
    }
    this.coffee = new Coffee(this.scene, bean, Boolean(pack.lit), () => this.wake());
    if (pack.lit) {
      const warm = spotTexture("255,222,160", 0.85);
      const pool = new Mesh(floor, new MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false }));
      pool.position.set(pack.width * 0.12, 0.0005, pack.depth * 0.7);
      pool.scale.set(pack.width * 2.7, 1, pack.depth * 3);
      pool.renderOrder = -2;
      this.scene.add(pool);
      this.clean.push(() => { warm.dispose(); pool.material.dispose(); });
    }
    this.half.target = stageRoom(1, pack).half;
    this.half.rest();
    this.clean.push(() => { this.coffee.dispose(); shape.dispose(); foil.dispose(); bend.dispose(); dark.dispose(); floor.dispose(); this.packs.forEach(({ shadow }) => shadow.material.dispose()); });
  }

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
    if (first || before.grind !== choice.grind || before.packs !== choice.packs) this.coffee.serve(choice.grind, packFoot(this.pack, choice.packs), packFoot(this.pack, before.packs), first);
    // Arrives as in the photo it replaces, and swings once: that is how the customer learns that it turns.
    if (first) this.turn.speed = 7;
    this.wake();
  }

  /** The pack is pressed and the coffee jumps. */
  tap() {
    this.packs.forEach((pack, i) => { if (pack.here) pack.press.speed = -(i ? 1.2 : 2.4); });
    const foot = packFoot(this.pack, this.choice.packs);
    this.coffee.serve(this.choice.grind, foot, foot, false);
    this.wake();
  }

  protected get busy() { return this.coffee.moving || this.packs.some(({ wait }) => wait > 0); }
  protected springs() { return [...this.coffee.springs, ...this.packs.flatMap((pack) => [pack.x, pack.y, pack.z, pack.yaw, pack.press])]; }
  protected room() { return stageRoom(this.choice.packs, this.pack); }
  protected solids() { return this.packs.filter(({ here }) => here).map(({ body }) => body); }

  protected step(dt: number) {
    for (const spring of this.coffee.springs) spring.step(dt);
    for (const pack of this.packs) {
      if (pack.wait > 0) { pack.wait -= dt; continue; }
      pack.x.step(dt); pack.z.step(dt); pack.yaw.step(dt); pack.press.step(dt);
      if (pack.here && pack.y.value > 0.002 && pack.y.target === 0) fall(pack.y, 0, (speed) => { pack.press.speed = Math.min(-0.4, speed * 0.55); }, dt);
      else if (!pack.here) pack.y.step(dt);
    }
  }

  protected pose(sway: number, dt: number) {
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
      shadow.material.opacity = (1 - far) * 0.95;
    });
    this.coffee.pose(dt);
  }
}
