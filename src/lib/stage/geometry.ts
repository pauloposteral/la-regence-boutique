import { BufferAttribute, BufferGeometry, IcosahedronGeometry } from "three";
import pouch from "./pouch.json";

/** Everything here is measured in heights of the pack: it stands on y = 0 and ends at y = 1, and its front looks to +z. */

type Point = readonly [number, number];
/**
 * Where each face is in the painted sheet (scripts/stage/paint.py), from left to right, in parts of its width.
 * The pouch: front and back. The bag: side (the two sides of the real one have the same art), front and back.
 */
const POUCH_BACK = 0.5;
const SHEET = { side: 360 / 1560, front: 720 / 1560, back: 480 / 1560 } as const;
const BACK_AT = SHEET.side + SHEET.front;

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (from: number, to: number, value: number) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Collects faces of a grid, so each side of the pack can have its own seams. */
class Sheets {
  private positions: number[] = [];
  private uvs: number[] = [];
  private index: number[] = [];

  /** `at(u, v)` gives position and texture for a grid that is `columns` by `rows`; `flip` when it is seen from the other side. */
  add(columns: number, rows: number, at: (u: number, v: number) => readonly [number, number, number, number, number], flip = false) {
    const first = this.positions.length / 3;
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const [x, y, z, s, t] = at(column / columns, row / rows);
        this.positions.push(x, y, z);
        this.uvs.push(s, t);
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const a = first + row * (columns + 1) + column, b = a + 1, c = a + columns + 1, d = c + 1;
        this.index.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(this.uvs), 2));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function onLine(line: readonly (readonly number[])[], t: number): Point {
  const at = clamp(t) * (line.length - 1);
  const i = Math.min(line.length - 2, Math.floor(at));
  return [mix(line[i][0], line[i + 1][0], at - i), mix(line[i][1], line[i + 1][1], at - i)];
}

/** The point inside the outline of the pouch (a Coons patch over its four sides). */
function insideOutline(u: number, v: number): Point {
  const [top, bottom, left, right] = [onLine(pouch.top, u), onLine(pouch.bottom, u), onLine(pouch.left, v), onLine(pouch.right, v)];
  const corners = [pouch.top[0], pouch.top[pouch.top.length - 1], pouch.bottom[0], pouch.bottom[pouch.bottom.length - 1]];
  const axis = (k: 0 | 1) => (1 - v) * top[k] + v * bottom[k] + (1 - u) * left[k] + u * right[k]
    - ((1 - u) * (1 - v) * corners[0][k] + u * (1 - v) * corners[1][k] + (1 - u) * v * corners[2][k] + u * v * corners[3][k]);
  return [axis(0), axis(1)];
}

/** LR Caramelo: a pouch that stands. Sealed and flat at the top and at the sides, full of coffee below. */
export function pouchGeometry(): BufferGeometry {
  const sheets = new Sheets();
  const fullness = (v: number) => 0.005 + 0.15 * smooth(0.07, 0.72, v) - 0.012 * smooth(0.86, 1, v);
  const across = (u: number) => Math.pow(Math.max(0, 1 - Math.pow(clamp(Math.abs(2 * u - 1) / 0.965), 2.5)), 0.72);
  const place = (u: number, v: number): readonly [number, number, number, number, number] => {
    const [x, y] = insideOutline(u, v);
    return [(x - 0.5) * pouch.aspect, 1 - y, fullness(v) * across(u), x, 1 - y];
  };
  sheets.add(44, 64, (u, v) => { const [x, y, z, s, t] = place(u, v); return [x, y, z, s * POUCH_BACK, t]; });
  // Seen from behind, what was at the left is at the right.
  sheets.add(44, 40, (u, v) => { const [x, y, z, s, t] = place(u, v); return [x, y, -z * 0.92, 1 - s * (1 - POUCH_BACK), t]; }, true);
  sheets.add(44, 1, (u, v) => { const [x, y, z, s, t] = place(u, 1); return [x, y, mix(z, -z * 0.92, v), 1 - s * (1 - POUCH_BACK), t + 0.012 + 0.02 * v]; });
  return sheets.build();
}

const BAG = { width: 0.318, depth: 0.178 } as const;

/** LR Mel: a bag with four seams. The top is pressed flat, so the sides fold inwards there, as a gusset does. */
export function bagGeometry(): BufferGeometry {
  const sheets = new Sheets();
  const half = BAG.width / 2;
  const open = (v: number) => 0.025 + 0.975 * Math.sin((Math.PI / 2) * clamp((v - 0.035) / 0.23)) ** 0.85;
  const full = (v: number) => Math.pow(Math.sin(Math.PI * clamp((v - 0.06) / 0.98)), 0.6) || 0;
  const front = (u: number, v: number) => (BAG.depth / 2) * open(v) + 0.026 * Math.pow(Math.sin(Math.PI * u), 0.75) * full(v);
  // The foil of the side keeps its width: what the top loses in depth goes inwards.
  const fold = (s: number, v: number) => (1 - Math.abs(2 * s - 1)) * (BAG.depth / 2) * Math.sqrt(1 - open(v) ** 2) - 0.012 * Math.sin(Math.PI * s) * full(v);

  sheets.add(36, 72, (u, v) => [mix(-half, half, u), 1 - v, front(u, v), SHEET.side + u * SHEET.front, 1 - v]);
  sheets.add(36, 40, (u, v) => [mix(-half, half, u), 1 - v, -front(u, v), 1 - u * SHEET.back, 1 - v], true);
  sheets.add(16, 72, (s, v) => [half - fold(s, v), 1 - v, mix(1, -1, s) * (BAG.depth / 2) * open(v), s * SHEET.side, 1 - v]);
  sheets.add(16, 72, (s, v) => [-half + fold(s, v), 1 - v, mix(-1, 1, s) * (BAG.depth / 2) * open(v), s * SHEET.side, 1 - v]);
  sheets.add(36, 1, (u, v) => [mix(-half, half, u), 0, mix(front(u, 1), -front(u, 1), v), BACK_AT + u * SHEET.back, 0.01 + 0.03 * v]);
  return sheets.build();
}

/** Where two sheets meet, one normal for both: the edge stays round and the light does not break on it. */
function weld(geometry: BufferGeometry): BufferGeometry {
  const [position, normal] = [geometry.getAttribute("position"), geometry.getAttribute("normal")];
  const together = new Map<string, number[]>();
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((value) => Math.round(value * 1e4)).join();
    together.set(key, [...(together.get(key) ?? []), i]);
  }
  for (const same of together.values()) {
    if (same.length < 2) continue;
    const sum = [0, 0, 0];
    for (const i of same) { sum[0] += normal.getX(i); sum[1] += normal.getY(i); sum[2] += normal.getZ(i); }
    const length = Math.hypot(...sum) || 1;
    for (const i of same) normal.setXYZ(i, sum[0] / length, sum[1] / length, sum[2] / length);
  }
  return geometry;
}

const BEAN_DEEP = 0.72;

/** A roasted bean: flat with its cut on one side, round on the other. Half of its length is 1. Its paint has the two sides next to each other: the flat one at the left. */
export function beanGeometry(): BufferGeometry {
  const sheets = new Sheets();
  const half = (side: 1 | -1) => (u: number, v: number): readonly [number, number, number, number, number] => {
    // From the middle of the side (v = 0) to its edge (v = 1).
    const angle = u * Math.PI * 2;
    const out = Math.sin((v * Math.PI) / 2);
    const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
    const up = Math.cos((v * Math.PI) / 2);
    const cut = side > 0 ? Math.exp(-(((z - 0.12 * Math.sin(x * 4.2) * (1 - x * x)) / 0.1) ** 2)) * smooth(1, 0.7, Math.abs(x)) : 0;
    const flat = side > 0 ? mix(0.62, 0.4, smooth(0.1, 0.6, up)) : 0.62;
    // The paint is spread by the distance over the bean and not by its shadow on the table, or it would run down its edge.
    return [x, side * up * flat - cut * 0.2, z * BEAN_DEEP, (side > 0 ? 0.25 : 0.75) + Math.cos(angle) * v * 0.24, 0.5 - Math.sin(angle) * v * 0.48];
  };
  sheets.add(22, 9, half(1), true);
  sheets.add(22, 6, half(-1));
  return weld(sheets.build());
}

/** One grain of ground coffee, broken and not round. */
export function grainGeometry(): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 0);
  const [position, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  const moved = new Map<string, number>();
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((value) => value.toFixed(3)).join();
    if (!moved.has(key)) moved.set(key, 0.68 + 0.5 * Math.abs(Math.sin(moved.size * 12.9898 + 4.1)));
    const by = moved.get(key) ?? 1;
    position.setXYZ(i, position.getX(i) * by, position.getY(i) * by * 0.8, position.getZ(i) * by);
    // One grain is a small piece of the painting, not all of it.
    uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.15);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The heap under the loose grains, with radius and height 1: from far away the finest coffee is only this. */
export function moundGeometry(profile: (distance: number) => number): BufferGeometry {
  const sheets = new Sheets();
  sheets.add(56, 22, (u, v) => {
    const angle = -u * Math.PI * 2;
    const bump = 0.035 * Math.sin(angle * 5 + v * 9) + 0.025 * Math.sin(angle * 11 - v * 21) + 0.02 * Math.sin(angle * 23 + v * 47);
    const distance = v * (1 + bump * 0.8);
    return [Math.cos(angle) * distance, Math.max(0, profile(v) + bump * (1 - v) * v * 2.2), Math.sin(angle) * distance, Math.cos(angle) * distance, Math.sin(angle) * distance];
  });
  return weld(sheets.build());
}
