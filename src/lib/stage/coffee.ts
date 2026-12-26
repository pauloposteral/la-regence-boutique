import { Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, MirroredRepeatWrapping, PlaneGeometry, type Object3D, type Texture } from "three";
import type { Grind } from "@/lib/grind";
import { Crowd } from "./crowd";
import { beanGeometry, grainGeometry, moundGeometry } from "./geometry";
import { GRIND_PAINT, MOUNDS, MOUND_DEEP, MOUND_WIDE, beanSpots, dice, groundSpots, moundHeight, moundPlace, type Foot } from "./layout";
import { spotTexture } from "./light";
import { Spring } from "./spring";
import { paint } from "./stage";

const BEANS = 34;
const GRAINS = 900;

/** The coffee at the foot of what is on the stage, in the grind that was chosen: beans, or a heap that grows where they broke. */
export class Coffee {
  private beans: Crowd;
  private grains: Crowd;
  private mound: Mesh;
  private spill: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private powder = new MeshStandardMaterial({ color: 0x3a1d0e, roughness: 1, envMapIntensity: 0.35 });
  private grit = new MeshStandardMaterial({ color: 0x4a2a17, roughness: 0.95, flatShading: true, envMapIntensity: 0.4 });
  private powders = new Map<string, Promise<Texture>>();
  private radius = new Spring(0.1, 0.1, 90, 15);
  /** Slow: it grows while the grains land on it. */
  private height = new Spring(0, 0, 24, 9.5);
  private grind: Grind | null = null;
  private dead = false;

  constructor(parent: Object3D, bean: Texture, lit: boolean, private wake: () => void) {
    this.beans = new Crowd(beanGeometry(), new MeshStandardMaterial({ map: bean, color: 0xc6a684, roughness: 0.5, envMapIntensity: 0.42 }), BEANS);
    this.grains = new Crowd(grainGeometry(), this.grit, GRAINS);
    const tints = new Color();
    const roll = dice(5);
    for (let i = 0; i < GRAINS; i++) this.grains.mesh.setColorAt(i, tints.setScalar(0.45 + roll() ** 2 * 1.5));
    this.mound = new Mesh(moundGeometry((distance) => moundHeight({ radius: 1, height: 1 }, distance)), this.powder);
    this.spill = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spotTexture("20,8,2", 0.72), transparent: true, depthWrite: false, toneMapped: false, opacity: lit ? 0.42 : 0.55 }));
    this.spill.renderOrder = -1;
    parent.add(this.beans.mesh, this.grains.mesh, this.mound, this.spill);
  }

  get springs() { return [this.radius, this.height]; }
  get moving() { return this.beans.moving || this.grains.moving; }

  /** Changing the grind breaks the beans, and the grounds come out of where they were. `old` is where the coffee was until now. */
  serve(grind: Grind | null, foot: Foot, old: Foot, first: boolean) {
    const before = this.grind;
    this.grind = grind;
    const ground = grind && grind !== "graos" ? groundSpots(grind, foot) : [];
    const beans = grind === "graos" || !grind ? beanSpots(foot) : [];
    const mound = grind && grind !== "graos" ? MOUNDS[grind] : null;
    if (mound) {
      const { x, z } = moundPlace(mound, foot);
      this.mound.position.set(x, 0, z);
      this.radius.target = mound.radius;
      this.spill.position.set(x, 0.001, z);
    } else this.spill.position.set(foot.beans.x, 0.001, foot.edge + 0.13);
    this.spill.scale.set(foot.beans.spread * 2.42, 1, 0.42);
    this.height.target = mound?.height ?? 0;
    if (grind && grind !== "graos") void this.pour(grind);
    const fromAbove = first || before === null;
    const breaking = before === "graos" && grind !== "graos";
    const seats = beanSpots(old);
    this.beans.send(beans,
      (i) => fromAbove ? [foot.beans.x + foot.beans.spread * Math.sin(i * 7.3) * 0.35, 1.1 + (i % 7) * 0.05, foot.edge + 0.07] : [ground[i]?.x ?? foot.beans.x, 0.04, foot.edge + 0.07],
      { hop: fromAbove ? 0.02 : 0.16, spread: fromAbove ? 0.5 : 0.18, time: fromAbove ? 0.75 : 0.5 });
    this.grains.send(ground,
      (i) => { const seat = seats[i % seats.length]; return breaking || !fromAbove ? [seat.x, 0.03, seat.z] : [foot.beans.x, 1.1, foot.edge + 0.07]; },
      { hop: 0.2, spread: 0.32, time: 0.55 });
  }

  /** The heap receives the painting of its grind. It comes when it is asked for, and the plain brown waits for it. */
  private async pour(grind: keyof typeof GRIND_PAINT) {
    try {
      const wanted = this.powders.get(grind) ?? paint(GRIND_PAINT[grind]);
      this.powders.set(grind, wanted);
      const map = await wanted;
      if (this.dead || this.grind !== grind) return;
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

  pose(dt: number) {
    this.beans.step(dt); this.grains.step(dt);
    const { radius, height } = this;
    this.mound.visible = height.value > 0.004;
    this.mound.scale.set(radius.value * MOUND_WIDE, Math.max(0.0001, height.value), radius.value * MOUND_DEEP);
    if (this.mound.visible) this.spill.scale.set(radius.value * 3.6, 1, radius.value * 2.5);
  }

  dispose() {
    this.dead = true;
    this.beans.dispose(); this.grains.dispose();
    this.mound.geometry.dispose(); this.powder.dispose();
    this.spill.geometry.dispose(); this.spill.material.map?.dispose(); this.spill.material.dispose();
    this.powders.forEach((texture) => { texture.then((map) => map.dispose()).catch(() => undefined); });
  }
}
