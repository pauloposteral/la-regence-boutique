import { Euler, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type MeshBasicMaterial, type MeshStandardMaterial } from "three";
import { dice, type Seat } from "./layout";

const TAU = Math.PI * 2;
const FLAT = new Quaternion();

/** Small things (beans or grains) that hop from one place to the next, all in one drawing call. */
export class Crowd {
  readonly mesh: InstancedMesh;
  /** A soft spot on the floor under each one, for the things large enough to have a shadow. */
  readonly shade: InstancedMesh | null = null;
  private from: Float32Array;
  private to: Float32Array;
  private turnFrom: Quaternion[];
  private turnTo: Quaternion[];
  private timing: Float32Array;
  private clock = 10;
  private length = 0;
  private roll = dice(11);

  /** `skins`: how many of them are painted on the sheet of the material, one over the other. */
  constructor(geometry: BufferGeometry, material: MeshStandardMaterial, private count: number, skins = 1, shade?: MeshBasicMaterial) {
    if (shade) {
      this.shade = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade, count);
      this.shade.frustumCulled = false;
      this.shade.renderOrder = -1;
    }
    if (skins > 1) {
      geometry.setAttribute("skin", new InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i % skins), 1));
      // WHY in the shader: one texture and one drawing call for all of them, and still no two neighbors alike.
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = `attribute float skin;\n${shader.vertexShader}`.replace("#include <uv_vertex>", `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv.y = (vMapUv.y + skin) / ${skins.toFixed(1)};\n#endif\n#ifdef USE_BUMPMAP\n vBumpMapUv.y = (vBumpMapUv.y + skin) / ${skins.toFixed(1)};\n#endif`);
      };
    }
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
  send(places: readonly (Seat | undefined)[], source: (i: number) => readonly [number, number, number], { hop = 0.12, spread = 0.35, time = 0.55 } = {}) {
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
      if (this.shade) {
        // It opens and goes away as the bean leaves the floor.
        const high = Math.max(0, this.now[at + 1] - this.now[at + 3] * 0.5), size = high < 0.3 ? this.now[at + 3] * (3 - high * 10) : 0;
        this.shade.setMatrixAt(i, this.matrix.compose(this.position.set(this.now[at] + this.now[at + 3] * 0.22, 0.0014, this.now[at + 2] - this.now[at + 3] * 0.1), FLAT, this.scale.set(size, 1, size * 0.86)));
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.shade) this.shade.instanceMatrix.needsUpdate = true;
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as MeshStandardMaterial).dispose(); this.mesh.dispose(); this.shade?.geometry.dispose(); this.shade?.dispose(); }
}
