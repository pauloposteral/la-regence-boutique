import { Group, MathUtils, Mesh, MeshBasicMaterial, PCFShadowMap, PlaneGeometry, ShadowMaterial, type BufferGeometry, type Texture } from "three";
import type { Grind } from "@/lib/grind";
import { MailerBox } from "./board";
import { Coffee } from "./coffee";
import { bagGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, BOX, BOX_ASIDE, BOX_FOOT, BOX_PAINT, BOX_ROOM, CLUB_KINDS, MAX_IN_BOX, SURPRISES, boxSpots, kindAt, type ClubCoffeeKind } from "./layout";
import { folds, spotTexture } from "./light";
import { Spring, fall } from "./spring";
import { Stage, foilOf, paint } from "./stage";

/** `coffee` is null for the surprise of the month. */
export interface BoxChoice { packs: number; coffee: ClubCoffeeKind | null; grind: Grind | null }

interface Standing {
  body: Group; looks: Record<ClubCoffeeKind, Mesh>; kind: ClubCoffeeKind; next: ClubCoffeeKind;
  /** How much of the spin that changes its coffee is done; 1 when it is still. */ spin: number;
  x: Spring; z: Spring; y: Spring; yaw: Spring; press: Spring; here: boolean; wait: number;
}

const TAU = Math.PI * 2;
/** Height where a pack is out of the stage. */
const AWAY = 2.3;
/** The box waits a little more turned than straight, so the customer sees that it has sides. */
const REST = -0.2;
/** In seconds: the lid starts after the box lands, and the packs come when it is out of the way. */
const LID_AFTER = 0.18, PACKS_AFTER = 0.62, SPIN_TIME = 0.72, NEXT_SURPRISE = 2.1;

/** The box of the club: it lands closed, opens, and receives the packs of the plan. */
export class BoxScene extends Stage<BoxChoice> {
  /** Everything that turns together: box, packs and the coffee beside it. */
  private table = new Group();
  private box: MailerBox;
  private packs: Standing[];
  private coffee: Coffee;
  private soft: MeshBasicMaterial;
  private drop = new Spring(1.1, 0, 60, 13);
  private squash = new Spring(0, 0, 300, 15);
  private lid = new Spring(0, 0, 46, 6.6);
  /** Until the lid may open. Below zero, it is open. */
  private closed = LID_AFTER;
  private round = 0;
  private surprise = 0;
  private started = false;
  private choice: BoxChoice = { packs: 1, coffee: null, grind: null };

  static async open(canvas: HTMLCanvasElement, onSlow: () => void): Promise<BoxScene> {
    const [board, paper, bean, ...art] = await Promise.all([BOX_PAINT.board, BOX_PAINT.paper, BEAN_PAINT, ...CLUB_KINDS.map((kind) => BOX_PAINT[kind])].map(paint));
    const stage = new BoxScene(canvas, board, paper, bean, art, onSlow);
    await stage.ready(board, paper, bean, ...art);
    return stage;
  }

  private constructor(canvas: HTMLCanvasElement, board: Texture, paper: Texture, bean: Texture, art: Texture[], onSlow: () => void) {
    super(canvas, onSlow);
    this.rise = 0.33;
    this.curious = 0.3;
    this.cast();
    this.box = new MailerBox(board, paper);
    const bend = folds();
    const shapes: Record<ClubCoffeeKind, BufferGeometry> = { "lr-caramelo-250g": pouchGeometry(), "lr-mel-500g": bagGeometry() };
    const foils = art.map((map) => foilOf(map, bend));
    this.packs = Array.from({ length: MAX_IN_BOX }, (_, place) => {
      const body = new Group();
      body.visible = false;
      const look = (kind: ClubCoffeeKind) => {
        const mesh = new Mesh(shapes[kind], foils[CLUB_KINDS.indexOf(kind)]);
        mesh.castShadow = mesh.receiveShadow = true;
        body.add(mesh);
        return mesh;
      };
      const looks = { "lr-caramelo-250g": look("lr-caramelo-250g"), "lr-mel-500g": look("lr-mel-500g") };
      this.table.add(body);
      const kind = kindAt(null, place, 0);
      return { body, looks, kind, next: kind, spin: 1, x: new Spring(0, 0, 90, 15), z: new Spring(0, 0, 90, 15), y: new Spring(AWAY, AWAY, 46, 12), yaw: new Spring(0, 0, 80, 14), press: new Spring(0, 0, 260, 13), here: false, wait: 0 };
    });
    this.coffee = new Coffee(this.table, bean, true, () => this.wake());

    const soft = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spotTexture("20,4,4", 0.8), transparent: true, depthWrite: false, toneMapped: false }));
    soft.position.y = 0.0004;
    soft.scale.set(BOX.width * 1.32, 1, BOX.depth * 1.6);
    soft.renderOrder = -3;
    const warm = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spotTexture("255,205,130", 0.52), transparent: true, depthWrite: false }));
    warm.position.set(BOX_FOOT.heap, 0.0006, BOX_FOOT.edge + 0.12);
    warm.scale.set(0.95, 1, 0.8);
    warm.renderOrder = -2;
    this.table.add(this.box.body, soft, warm);
    this.table.position.x = BOX_ASIDE;
    this.scene.add(this.table);
    this.soft = soft.material;
    this.half.value = this.half.target = BOX_ROOM.half;
    this.clean.push(() => {
      this.coffee.dispose(); this.box.dispose(); bend.dispose();
      Object.values(shapes).forEach((shape) => shape.dispose());
      foils.forEach((foil) => foil.dispose());
      for (const { geometry, material } of [soft, warm]) { geometry.dispose(); material.map?.dispose(); material.dispose(); }
    });
  }

  /** One lamp throws the shadows of the packs on the lid, on the paper and on the floor. */
  private cast() {
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.key.intensity = 1.9;
    this.key.position.set(-1.5, 3.1, 2.7);
    this.key.castShadow = true;
    const { shadow } = this.key;
    shadow.mapSize.setScalar(1024);
    Object.assign(shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.5, near: 0.5, far: 8 });
    shadow.radius = 5;
    shadow.bias = -0.0006;
    shadow.normalBias = 0.012;
    const floor = new Mesh(new PlaneGeometry(5, 4).rotateX(-Math.PI / 2), new ShadowMaterial({ color: 0x1c0406, opacity: 0.42 }));
    floor.receiveShadow = true;
    floor.renderOrder = -4;
    this.scene.add(floor);
    this.clean.push(() => { floor.geometry.dispose(); floor.material.dispose(); shadow.dispose(); });
  }

  show(choice: BoxChoice) {
    const before = this.choice;
    const first = !this.started;
    this.choice = choice;
    this.started = true;
    const spots = boxSpots(choice.packs);
    let order = 0;
    if (first || before.coffee !== choice.coffee || before.packs !== choice.packs) { this.round = 0; this.surprise = choice.coffee ? 0 : NEXT_SURPRISE + (first ? 1.6 : 0); }
    this.packs.forEach((pack, place) => {
      const spot = spots[place];
      const kind = kindAt(choice.coffee, place, this.round);
      if (spot) {
        [pack.x.target, pack.z.target, pack.yaw.target] = [spot.x, spot.z, spot.yaw];
        if (pack.here) { this.change(pack, kind); return; }
        pack.x.rest(); pack.z.rest(); pack.yaw.rest();
        pack.kind = pack.next = kind;
        pack.spin = 1;
        pack.y.value = BOX.floor + 1.75; pack.y.speed = 0; pack.y.target = BOX.floor;
        pack.wait = (first ? LID_AFTER + PACKS_AFTER + 0.45 : 0.05) + 0.13 * order++;
        pack.here = true;
      } else if (pack.here) { pack.here = false; pack.y.target = AWAY + 0.2; pack.wait = 0; }
    });
    if (first || before.grind !== choice.grind) this.coffee.serve(choice.grind, BOX_FOOT, BOX_FOOT, first);
    this.wake();
  }

  /** The pack jumps, turns around, and comes back as the other coffee: it changes when it is seen from the side. */
  private change(pack: Standing, kind: ClubCoffeeKind) {
    if (pack.next === kind) return;
    pack.next = kind;
    if (pack.spin >= 1) pack.spin = 0;
  }

  /** The packs are pressed, the lid swings and the coffee jumps. */
  tap() {
    this.packs.forEach((pack, i) => { if (pack.here) pack.press.speed = -(2.2 - i * 0.4); });
    if (this.closed <= 0) this.lid.speed = -1.6;
    this.coffee.serve(this.choice.grind, BOX_FOOT, BOX_FOOT, false);
    this.wake();
  }

  protected get busy() { return this.coffee.moving || this.closed > 0 || this.surprise > 0 || this.packs.some(({ wait, spin }) => wait > 0 || spin < 1); }
  protected springs() { return [this.drop, this.squash, this.lid, ...this.coffee.springs, ...this.packs.flatMap((pack) => [pack.x, pack.y, pack.z, pack.yaw, pack.press])]; }
  protected room() { return BOX_ROOM; }
  protected solids() { return [this.box.body, ...this.packs.filter(({ here }) => here).map(({ body }) => body)]; }

  protected step(dt: number) {
    for (const spring of [this.squash, this.lid, ...this.coffee.springs]) spring.step(dt);
    if (!this.drop.resting) fall(this.drop, 0, (speed) => { this.squash.speed = Math.min(-0.3, speed * 0.4); }, dt);
    else if (this.closed > 0) { this.closed -= dt; if (this.closed <= 0) { this.lid.target = 1; this.lid.speed = 2; } }
    if (this.surprise > 0) {
      this.surprise -= dt;
      if (this.surprise <= 0) {
        this.round++;
        this.packs.forEach((pack, place) => { if (pack.here) this.change(pack, kindAt(null, place, this.round)); });
        if (this.round < SURPRISES) this.surprise = NEXT_SURPRISE;
      }
    }
    for (const pack of this.packs) {
      if (pack.wait > 0) { pack.wait -= dt; continue; }
      pack.x.step(dt); pack.z.step(dt); pack.yaw.step(dt); pack.press.step(dt);
      if (pack.spin < 1) {
        const before = pack.spin;
        pack.spin = Math.min(1, pack.spin + dt / SPIN_TIME);
        if (turned(before) < 0.25 && turned(pack.spin) >= 0.25) pack.kind = pack.next;
        if (pack.spin === 1) { pack.press.speed = -1.1; if (pack.kind !== pack.next) pack.spin = 0; }
      }
      if (!pack.here) pack.y.step(dt);
      else if (pack.y.value > BOX.floor + 0.002) fall(pack.y, BOX.floor, (speed) => { pack.press.speed = Math.min(-0.4, speed * 0.5); this.squash.speed += speed * 0.06; }, dt);
    }
  }

  protected pose(sway: number, dt: number) {
    this.table.rotation.set(this.nod.value * 0.22, REST + this.turn.value + sway, 0, "YXZ");
    this.box.body.position.y = this.drop.value;
    this.box.body.scale.y = 1 + this.squash.value;
    this.soft.opacity = MathUtils.clamp(1 - this.drop.value, 0, 1);
    this.box.set(this.lid.value);
    this.packs.forEach((pack) => {
      const { body, press, spin } = pack;
      body.visible = pack.here ? pack.wait <= 0 : pack.y.value < AWAY;
      if (!body.visible) return;
      for (const kind of CLUB_KINDS) pack.looks[kind].visible = kind === pack.kind;
      body.position.set(pack.x.value, pack.y.value + 0.34 * Math.sin(Math.PI * spin), pack.z.value);
      body.rotation.y = pack.yaw.value + turned(spin) * TAU;
      body.scale.set(1 - press.value * 0.45, 1 + press.value, 1 - press.value * 0.45);
    });
    this.coffee.pose(dt);
  }
}

/** How much of the turn is done: slow at the start and at the end. */
const turned = (spin: number) => MathUtils.smootherstep(spin, 0, 1);
