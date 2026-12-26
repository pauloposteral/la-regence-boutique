import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry, SphereGeometry } from "three";
import pouch from "./pouch.json";

/** Everything here is measured in heights of the pack: it stands on y = 0 and ends at y = 1, and its front looks to +z. */

type Point = readonly [number, number];
/** Part of the texture that has the art; the rest is a strip of plain foil (scripts/stage/packs.py). */
const ART = { caramelo: 638 / 662, mel: 800 / 824 } as const;
const plainU = (art: number) => art + (1 - art) / 2;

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
  sheets.add(44, 64, (u, v) => { const [x, y, z, s, t] = place(u, v); return [x, y, z, s * ART.caramelo, t]; });
  sheets.add(44, 40, (u, v) => { const [x, y, z, , t] = place(u, v); return [x, y, -z * 0.92, plainU(ART.caramelo), t]; }, true);
  sheets.add(44, 1, (u, v) => { const [x, y, z, , t] = place(u, 1); return [x, y, mix(z, -z * 0.92, v), plainU(ART.caramelo), t]; });
  return sheets.build();
}

const BAG = { width: 0.304, depth: 0.178, side: 144 / 800 } as const;

/** LR Mel: a bag with four seams. The top is pressed flat, so the sides fold inwards there, as a gusset does. */
export function bagGeometry(): BufferGeometry {
  const sheets = new Sheets();
  const half = BAG.width / 2;
  const open = (v: number) => 0.025 + 0.975 * Math.sin((Math.PI / 2) * clamp((v - 0.035) / 0.23)) ** 0.85;
  const full = (v: number) => Math.pow(Math.sin(Math.PI * clamp((v - 0.06) / 0.98)), 0.6) || 0;
  const front = (u: number, v: number) => (BAG.depth / 2) * open(v) + 0.026 * Math.pow(Math.sin(Math.PI * u), 0.75) * full(v);
  // The foil of the side keeps its width: what the top loses in depth goes inwards.
  const fold = (s: number, v: number) => (1 - Math.abs(2 * s - 1)) * (BAG.depth / 2) * Math.sqrt(1 - open(v) ** 2) - 0.012 * Math.sin(Math.PI * s) * full(v);

  sheets.add(36, 72, (u, v) => [mix(-half, half, u), 1 - v, front(u, v), mix(BAG.side, 1 - BAG.side, u) * ART.mel, 1 - v]);
  sheets.add(36, 40, (u, v) => [mix(-half, half, u), 1 - v, -front(u, v), plainU(ART.mel), 1 - v], true);
  sheets.add(16, 72, (s, v) => [half - fold(s, v), 1 - v, mix(1, -1, s) * (BAG.depth / 2) * open(v), mix(1 - BAG.side, 1, s) * ART.mel, 1 - v]);
  sheets.add(16, 72, (s, v) => [-half + fold(s, v), 1 - v, mix(-1, 1, s) * (BAG.depth / 2) * open(v), mix(0, BAG.side, s) * ART.mel, 1 - v]);
  sheets.add(36, 1, (u, v) => [mix(-half, half, u), 0, mix(front(u, 1), -front(u, 1), v), plainU(ART.mel), 0]);
  return sheets.build();
}

const ROAST = { deep: new Color("#1f0e07"), body: new Color("#4d2713"), chaff: new Color("#a3764c") };

/** A roasted bean: round on one side, flat with its cut on the other. Half of its length is 1. */
export function beanGeometry(): BufferGeometry {
  const geometry = new SphereGeometry(1, 26, 18);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const paint = new Color();
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const flat = smooth(0, 0.5, y);
    const cut = Math.exp(-(((z - 0.1 * Math.sin(x * 2.6)) / 0.13) ** 2)) * flat * smooth(1.02, 0.72, Math.abs(x));
    position.setXYZ(i, x, y * mix(0.62, 0.36, flat) - cut * 0.24, z * 0.72);
    paint.copy(ROAST.body).lerp(ROAST.deep, 0.55 * smooth(0.55, 1, Math.abs(z)) + 0.25 * smooth(0.1, -0.9, y)).lerp(ROAST.deep, cut * 0.75).lerp(ROAST.chaff, smooth(0.35, 0.6, cut) * smooth(0.95, 0.6, cut) * 0.5);
    colors.set([paint.r, paint.g, paint.b], i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** One grain of ground coffee, broken and not round. */
export function grainGeometry(): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 0);
  const position = geometry.getAttribute("position");
  const moved = new Map<string, number>();
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((value) => value.toFixed(3)).join();
    if (!moved.has(key)) moved.set(key, 0.68 + 0.5 * Math.abs(Math.sin(moved.size * 12.9898 + 4.1)));
    const by = moved.get(key) ?? 1;
    position.setXYZ(i, position.getX(i) * by, position.getY(i) * by * 0.8, position.getZ(i) * by);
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
    return [Math.cos(angle) * distance, Math.max(0, profile(v) + bump * (1 - v) * v * 2.2), Math.sin(angle) * distance, u, v];
  });
  return sheets.build();
}
