import { Euler, InstancedMesh, MathUtils, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { dice, type Seat } from "./layout";

const TAU = Math.PI * 2;

/** Small things (beans or grains) that hop from one place to the next, all in one drawing call. */
export class Crowd {
  readonly mesh: InstancedMesh;
  private from: Float32Array;
  private to: Float32Array;
  private turnFrom: Quaternion[];
  private turnTo: Quaternion[];
  private timing: Float32Array;
  private clock = 10;
  private length = 0;
  private roll = dice(11);

  constructor(geometry: BufferGeometry, material: MeshStandardMaterial, private count: number) {
    this.mesh = new InstancedMesh(geometry, material, count);
    this.mesh.frustumCulled = false;
    // x, y, z, size of each one
    this.from = new Float32Array(count * 4);
    this.to = new Float32Array(count * 4);
    this.turnFrom = Array.from({ length: count }, () => new Quaternion());
    this.turnTo = Array.from({ length: count }, () => new Quaternion());
    this.timing = new Float32Array(count * 3); // delay, duration, height of the hop
    this.write(0);
  }

  get moving() { return this.clock < this.length; }

  /** Where one of them is now: x, y, z and size. */
  at(i: number): readonly number[] { return Array.from(this.now.subarray(i * 4, i * 4 + 4)); }

  /** Sends each one to its new place. Who has no place goes away; who comes now starts at `source`. */
  send(places: readonly Seat[], source: (i: number) => readonly [number, number, number], { hop = 0.12, spread = 0.35, time = 0.55 } = {}) {
    this.write(this.clock);
    this.length = 0;
    for (let i = 0; i < this.count; i++) {
      const at = i * 4;
      const place = places[i];
      const wasHere = this.now[at + 3] > 0.0001;
      if (!wasHere && place) this.now.set([...source(i), 0], at);
      this.from.set(this.now.subarray(at, at + 4), at);
      this.turnFrom[i].copy(wasHere ? this.turnNow[i] : this.spin());
      if (place) { this.to.set([place.x, place.y, place.z, place.size], at); this.turnTo[i].setFromEuler(new Euler(place.lean, place.yaw, place.roll, "YXZ")); }
      else { this.to.set([this.now[at] * 1.15, 0, this.now[at + 2] * 1.1, 0], at); this.turnTo[i].copy(this.spin()); }
      const delay = this.roll() * spread, duration = time * (0.75 + this.roll() * 0.5);
      this.timing.set([delay, duration, hop * (0.5 + this.roll())], i * 3);
      this.length = Math.max(this.length, delay + duration);
    }
    this.clock = 0;
  }

  step(dt: number) {
    if (!this.moving) return;
    this.clock += dt;
    this.write(this.clock);
  }

  private spin() { return new Quaternion().setFromEuler(new Euler(this.roll() * TAU, this.roll() * TAU, this.roll() * TAU)); }
  private now = new Float32Array(0);
  private turnNow: Quaternion[] = [];
  private matrix = new Matrix4();
  private position = new Vector3();
  private scale = new Vector3();

  private write(clock: number) {
    if (!this.now.length) { this.now = new Float32Array(this.count * 4); this.turnNow = this.turnFrom.map((turn) => turn.clone()); }
    for (let i = 0; i < this.count; i++) {
      const at = i * 4, t = i * 3;
      const p = this.timing[t + 1] ? MathUtils.clamp((clock - this.timing[t]) / this.timing[t + 1], 0, 1) : 1;
      // Up and down as thrown, and then one small bounce.
      const flight = Math.min(1, p / 0.78), after = Math.max(0, (p - 0.78) / 0.22);
      const lift = this.timing[t + 2] * (4 * flight * (1 - flight) + 0.18 * 4 * after * (1 - after));
      for (let k = 0; k < 4; k++) this.now[at + k] = MathUtils.lerp(this.from[at + k], this.to[at + k], k === 3 ? MathUtils.smoothstep(p, 0, 0.45) : flight);
      this.now[at + 1] += p < 1 ? lift : 0;
      this.turnNow[i].slerpQuaternions(this.turnFrom[i], this.turnTo[i], flight);
      this.position.fromArray(this.now, at);
      this.matrix.compose(this.position, this.turnNow[i], this.scale.setScalar(Math.max(0.00001, this.now[at + 3])));
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as MeshStandardMaterial).dispose(); this.mesh.dispose(); }
}
