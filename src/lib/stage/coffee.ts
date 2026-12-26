import { Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Object3D, type Texture } from "three";
import type { Grind } from "@/lib/grind";
import { Crowd } from "./crowd";
import { beanGeometry, grainGeometry } from "./geometry";
import { BEAN_SKINS, FAR_BEANS, GRAINS, HEAPS, MOUNDS, MOUND_WIDE, NEAR_BEANS, beanSpots, dice, farSeats, groundSpots, moundPlace, trailSpots, type Foot, type Seat, type Sight } from "./layout";
import { spotTexture } from "./light";
import { Spring } from "./spring";

/** The painting of a heap has loose grains around it: this is how much wider than the heap it is, and its height in parts of its width. */
const HEAP_ROOM = 1.42, HEAP_TALL = 240 / 384;

/** The coffee at the foot of what is on the stage, in the grind that was chosen: beans, or a heap that grows where they broke. */
export class Coffee {
  private beans: Crowd;
  private grains: Crowd;
  private heap: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private spill: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private dark = spotTexture([16, 6, 2], 0.8);
  private under = new MeshBasicMaterial({ map: this.dark, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 });
  private grit = new MeshStandardMaterial({ color: 0x4d2c1a, roughness: 0.95, flatShading: true, envMapIntensity: 0.4 });
  /** Slow: it grows while the grains land on it. */
  private grown = new Spring(0, 0, 26, 9.5);
  private wide = 0.4;
  private grind: Grind | null = null;

  /** `rise`: the angle of the camera, for the painted heap to face it. */
  constructor(parent: Object3D, bean: Texture, private heaps: Texture, private rise: number) {
    this.beans = new Crowd(beanGeometry(), new MeshStandardMaterial({ map: bean, bumpMap: bean, bumpScale: 0.6, color: 0xe2cdb8, roughness: 0.46, envMapIntensity: 0.6 }), NEAR_BEANS + FAR_BEANS, BEAN_SKINS, this.under);
    this.beans.mesh.receiveShadow = true;
    if (this.beans.shade) parent.add(this.beans.shade);
    this.grains = new Crowd(grainGeometry(), this.grit, GRAINS);
    this.grains.mesh.receiveShadow = true;
    const tint = new Color();
    const roll = dice(5);
    // Dark and light pieces, and once in a while the pale skin of the bean.
    for (let i = 0; i < GRAINS; i++) this.grains.mesh.setColorAt(i, i % 41 === 7 ? tint.setRGB(2.6, 2.7, 2.6) : tint.setScalar(0.42 + roll() ** 2 * 1.2));
    heaps.repeat.set(1 / HEAPS.length, 1);
    this.heap = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), new MeshBasicMaterial({ map: heaps, transparent: true, depthWrite: false, toneMapped: false }));
    this.heap.visible = false;
    this.spill = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: this.dark, transparent: true, depthWrite: false, toneMapped: false }));
    this.spill.renderOrder = -1;
    parent.add(this.beans.mesh, this.grains.mesh, this.heap, this.spill);
  }

  get springs() { return [this.grown]; }
  get moving() { return this.beans.moving || this.grains.moving; }

  /**
   * Changing the grind breaks the beans, and the grounds come out of where they were. `old` is where the coffee was until now.
   * With `sight`, some of it rolls away, past the color of the stage.
   */
  serve(grind: Grind | null, foot: Foot, old: Foot, first: boolean, sight?: Sight) {
    const before = this.grind;
    this.grind = grind;
    const ground = grind && grind !== "graos" ? grind : null;
    const far = sight ? farSeats(sight, foot) : [];
    const grains: Seat[] = ground ? [...groundSpots(ground, foot), ...(sight ? trailSpots(ground, sight, foot) : [])] : [];
    // Broken, only the ones that rolled away are still beans.
    const near: (Seat | undefined)[] = ground ? Array.from({ length: NEAR_BEANS }) : beanSpots(foot);
    if (ground) {
      const mound = MOUNDS[ground];
      const { x, z } = moundPlace(mound, foot);
      this.wide = mound.radius * 2 * MOUND_WIDE * HEAP_ROOM;
      this.heap.position.set(x, 0, z + mound.radius * 0.5);
      this.heaps.offset.x = HEAPS.indexOf(ground) / HEAPS.length;
      if (before !== grind) { this.grown.value = Math.min(this.grown.value, 0.12); this.grown.speed = 0; }
      this.spill.position.set(x, 0.001, z);
      this.spill.scale.set(this.wide * 1.25, 1, mound.radius * 2.7);
    }
    this.grown.target = ground ? 1 : 0;
    const fromAbove = first || before === null;
    const breaking = before === "graos" && ground !== null;
    const seats = beanSpots(old);
    this.beans.send([...near, ...far],
      (i) => fromAbove ? [foot.beans.x * 0.4 + foot.beans.spread * Math.sin(i * 7.3) * 0.3, 1.05 + (i % 7) * 0.05, foot.edge + 0.07] : [grains[i]?.x ?? foot.beans.x, 0.04, foot.edge + 0.07],
      { hop: fromAbove ? 0.03 : 0.2, spread: fromAbove ? 0.65 : 0.2, time: fromAbove ? 0.85 : 0.6 });
    this.grains.send(grains,
      (i) => { const seat = seats[i % seats.length]; return breaking || !fromAbove ? [seat.x, 0.03, seat.z] : [foot.beans.x, 1.1, foot.edge + 0.07]; },
      { hop: 0.26, spread: 0.34, time: 0.6 });
  }

  /** `turned`: how much what holds the coffee is turned. The painted heap always faces who looks. */
  pose(dt: number, turned = 0) {
    this.beans.step(dt); this.grains.step(dt);
    const grown = Math.max(0, this.grown.value);
    this.heap.visible = this.spill.visible = grown > 0.02;
    this.heap.scale.set(this.wide * (0.5 + 0.5 * grown), this.wide * HEAP_TALL * grown, 1);
    this.heap.rotation.set(-Math.asin(this.rise), -turned, 0, "YXZ");
    this.spill.material.opacity = 0.75 * Math.min(1, grown);
  }

  dispose() {
    this.beans.dispose(); this.grains.dispose();
    this.dark.dispose(); this.under.dispose();
    for (const { geometry, material } of [this.heap, this.spill]) { geometry.dispose(); material.dispose(); }
  }
}
