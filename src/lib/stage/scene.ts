import { Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from "three";
import type { Grind } from "@/lib/grind";
import { Coffee } from "./coffee";
import { bagGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, HEAP_PAINT, MAX_PACKS, packFoot, packSpots, stageRoom, type Sight, type StageFrame, type StagePack } from "./layout";
import { ROOM_PAINT, spotTexture } from "./light";
import { Spring, fall } from "./spring";
import { Stage, foilOf, measure, paint } from "./stage";

interface Standing { body: Group; shadow: Mesh<PlaneGeometry, MeshBasicMaterial>; x: Spring; z: Spring; y: Spring; yaw: Spring; press: Spring; here: boolean; wait: number }

export interface StageChoice { packs: number; grind: Grind | null }

/** Height where a pack is out of the stage. */
const AWAY = 1.9;

interface PackPaints { art: Texture; surface: Texture; bean: Texture; heaps: Texture; taste: Texture; cafe: Texture }

/** The coffee on a small stage: packs that land, turn under the finger, and the same coffee at their feet in the grind that was chosen. */
export class PackScene extends Stage<StageChoice> {
  private packs: Standing[] = [];
  private coffee: Coffee;
  /** What the coffee tastes of, painted: it always faces who looks, because the pack turns and the table does not. */
  private taste: { body: Mesh<PlaneGeometry, MeshBasicMaterial>; shadow: Mesh<PlaneGeometry, MeshBasicMaterial>; x: Spring; z: Spring; y: Spring; press: Spring; wait: number };
  private choice: StageChoice = { packs: 1, grind: null };

  static async open(canvas: HTMLCanvasElement, pack: StagePack, onSlow: () => void): Promise<PackScene> {
    const [art, bean, heaps, taste, cafe, surface] = await Promise.all([...[pack.texture, BEAN_PAINT, HEAP_PAINT, pack.taste.paint, ROOM_PAINT].map(paint), measure(pack.surface)]);
    const stage = new PackScene(canvas, pack, { art, bean, heaps, taste, cafe, surface }, onSlow);
    await stage.ready(art, bean, heaps, taste, surface);
    return stage;
  }

  private constructor(canvas: HTMLCanvasElement, private pack: StagePack, { art, surface, bean, heaps, taste, cafe }: PackPaints, onSlow: () => void) {
    super(canvas, cafe, onSlow);
    this.rise = 0.23;
    this.cast({ reach: 1.5, color: 0x0c0502, opacity: 0.46 });
    const foil = foilOf(art, surface);
    const shape = pack.shape === "bag" ? bagGeometry() : pouchGeometry();
    const dark = spotTexture([14, 6, 2], 0.85);
    const floor = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const under = () => {
      const shadow = new Mesh(floor, new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, toneMapped: false }));
      shadow.renderOrder = -1;
      shadow.visible = false;
      return shadow;
    };
    for (let i = 0; i < MAX_PACKS; i++) {
      const body = new Group();
      const mesh = new Mesh(shape, foil);
      mesh.castShadow = mesh.receiveShadow = true;
      body.add(mesh);
      body.visible = false;
      const shadow = under();
      this.scene.add(body, shadow);
      this.packs.push({ body, shadow, x: new Spring(0, 0, 90, 15), z: new Spring(0, 0, 90, 15), y: new Spring(AWAY, AWAY, 60, 13), yaw: new Spring(0, 0, 80, 14), press: new Spring(0, 0, 260, 13), here: false, wait: 0 });
    }
    // WHY `alphaTest`: with it the shadow has the shape of the painting, and not of the square around it.
    const body = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), new MeshBasicMaterial({ map: taste, transparent: true, alphaTest: 0.02, depthWrite: false, toneMapped: false }));
    body.castShadow = true;
    body.visible = false;
    this.taste = { body, shadow: under(), x: new Spring(0, 0, 90, 15), z: new Spring(0, 0, 90, 15), y: new Spring(1.5, 0, 60, 13), press: new Spring(0, 0, 260, 13), wait: 0.12 };
    this.scene.add(body, this.taste.shadow);
    this.coffee = new Coffee(this.scene, bean, heaps, this.rise);
    this.half.target = stageRoom(1, pack).half;
    this.half.rest();
    this.clean.push(() => {
      this.coffee.dispose(); shape.dispose(); foil.dispose(); dark.dispose(); floor.dispose();
      body.geometry.dispose(); body.material.dispose(); this.taste.shadow.material.dispose();
      this.packs.forEach(({ shadow }) => shadow.material.dispose());
    });
  }

  /** Another size of screen: what rolled away finds its place again. */
  resize(frame: StageFrame, density: number) {
    const before = this.frameBox;
    super.resize(frame, density);
    if (!this.packs[0].here || !frame.color || (before.width === frame.width && before.height === frame.height)) return;
    const foot = packFoot(this.pack, this.choice.packs);
    this.coffee.serve(this.choice.grind, foot, foot, false, this.sight());
  }

  private sight(): Sight { return { frame: this.frameBox, room: stageRoom(this.choice.packs, this.pack), rise: this.rise }; }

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
    const foot = packFoot(this.pack, choice.packs);
    this.taste.x.target = spots[0].x + this.pack.taste.x + Math.min(...spots.map(({ x }) => x)) * 0.5;
    this.taste.z.target = foot.edge + 0.03;
    if (first) { this.taste.x.rest(); this.taste.z.rest(); }
    if (first || before.grind !== choice.grind || before.packs !== choice.packs) this.coffee.serve(choice.grind, foot, packFoot(this.pack, before.packs), first, this.sight());
    // Arrives as in the photo it replaces, and swings once: that is how the customer learns that it turns.
    if (first) this.turn.speed = 7;
    this.wake();
  }

  /** The pack is pressed and the coffee jumps. */
  tap() {
    this.packs.forEach((pack, i) => { if (pack.here) pack.press.speed = -(i ? 1.2 : 2.4); });
    const foot = packFoot(this.pack, this.choice.packs);
    this.taste.press.speed = -1.6;
    this.coffee.serve(this.choice.grind, foot, foot, false, this.sight());
    this.wake();
  }

  protected get busy() { return this.coffee.moving || this.taste.wait > 0 || this.packs.some(({ wait }) => wait > 0); }
  protected springs() { return [...this.coffee.springs, this.taste.x, this.taste.y, this.taste.z, this.taste.press, ...this.packs.flatMap((pack) => [pack.x, pack.y, pack.z, pack.yaw, pack.press])]; }
  protected room() { return stageRoom(this.choice.packs, this.pack); }
  protected solids() { return this.packs.filter(({ here }) => here).map(({ body }) => body); }

  protected step(dt: number) {
    for (const spring of [...this.coffee.springs, this.taste.x, this.taste.z, this.taste.press]) spring.step(dt);
    if (this.taste.wait > 0) this.taste.wait -= dt;
    else if (!this.taste.y.resting) fall(this.taste.y, 0, (speed) => { this.taste.press.speed = Math.min(-0.3, speed * 0.5); }, dt);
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
      shadow.material.opacity = 1 - far;
    });
    const { body, shadow, x, y, z, press } = this.taste;
    const { width, tall } = this.pack.taste;
    body.visible = shadow.visible = this.packs[0].here;
    body.position.set(x.value, y.value, z.value);
    body.rotation.x = -Math.asin(this.rise);
    body.scale.set(width * (1 - press.value * 0.4), width * tall * (1 + press.value), 1);
    const high = MathUtils.clamp(y.value, 0, 1);
    shadow.position.set(x.value + 0.01, 0.0012, z.value);
    shadow.scale.set(width * 1.25 * (1 + high * 0.5), 1, width * 0.62 * (1 + high * 0.5));
    shadow.material.opacity = 1 - high;
    this.coffee.pose(dt);
  }
}
