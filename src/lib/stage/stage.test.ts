import { existsSync } from "node:fs";
import { BoxGeometry, Box3, MeshStandardMaterial, type BufferGeometry } from "three";
import { describe, expect, it, vi } from "vitest";
import { Crowd } from "./crowd";
import { bagGeometry, beanGeometry, grainGeometry, moundGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, GRIND_PAINT, MAX_PACKS, MOUNDS, beanSpots, dice, groundSpots, moundHeight, packSpots, stagePack, stageRoom, type StagePack } from "./layout";
import { Spring, frameTime, paceWatch } from "./spring";

const mel = stagePack("lr-mel-500g") as StagePack;
const caramelo = stagePack("lr-caramelo-250g") as StagePack;
const sizeOf = (geometry: BufferGeometry) => { geometry.computeBoundingBox(); return geometry.boundingBox as Box3; };

describe("os pacotes no palco", () => {
  it("só os cafés fotografados têm palco, e tudo o que eles mostram está pintado no site", () => {
    expect(stagePack("cafe-que-nao-existe")).toBeNull();
    for (const pack of [mel, caramelo]) expect(existsSync(`public${pack.texture}`)).toBe(true);
    for (const paint of [BEAN_PAINT, ...Object.values(GRIND_PAINT)]) expect(existsSync(`public${paint}`)).toBe(true);
  });

  it("a frente mostra a frente e as costas mostram as costas, sem espelhar a letra", () => {
    // Of the painted sheet, each pack has the front and the back in these parts of the width.
    for (const [geometry, front, back] of [[bagGeometry(), [360 / 1560, 1080 / 1560], [1080 / 1560, 1]], [pouchGeometry(), [0, 0.5], [0.5, 1]]] as const) {
      const [position, normal, uv] = ["position", "normal", "uv"].map((name) => geometry.getAttribute(name));
      const seen = { front: [] as [number, number][], back: [] as [number, number][] };
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) < 0.3 || position.getY(i) > 0.8 || Math.abs(normal.getZ(i)) < 0.8) continue;
        // From behind, the right hand of who looks is at -x.
        if (normal.getZ(i) > 0) seen.front.push([position.getX(i), uv.getX(i)]); else seen.back.push([-position.getX(i), uv.getX(i)]);
      }
      for (const [points, [from, to]] of [[seen.front, front], [seen.back, back]] as const) {
        expect(points.length).toBeGreaterThan(50);
        for (const [, u] of points) { expect(u).toBeGreaterThanOrEqual(from - 1e-6); expect(u).toBeLessThanOrEqual(to + 1e-6); }
        const middle = points.reduce((sum, [, u]) => sum + u, 0) / points.length;
        expect(points.filter(([x]) => x > 0.05).every(([, u]) => u > middle)).toBe(true);
        expect(points.filter(([x]) => x < -0.05).every(([, u]) => u < middle)).toBe(true);
      }
    }
  });

  it.each([1, 2, 3, 4, 5])("com %i, cada pacote tem o seu lugar e todos cabem na câmera", (count) => {
    for (const pack of [mel, caramelo]) {
      const spots = packSpots(count, pack);
      expect(spots).toHaveLength(count);
      expect(new Set(spots.map(({ x, z }) => `${x} ${z}`)).size).toBe(count);
      for (const { x } of spots) expect(Math.abs(x) + pack.width / 2).toBeLessThanOrEqual(stageRoom(count, pack).half);
    }
  });

  it("não desenha mais do que dá para ver, nem menos do que um", () => {
    expect(packSpots(12, mel)).toHaveLength(MAX_PACKS);
    expect(packSpots(0, mel)).toHaveLength(1);
  });

  it("os dois ficam em pé no chão, com 1 de altura e a largura combinada", () => {
    for (const [geometry, pack] of [[bagGeometry(), mel], [pouchGeometry(), caramelo]] as const) {
      const { min, max } = sizeOf(geometry);
      expect(min.y).toBeCloseTo(0, 1);
      expect(max.y).toBeCloseTo(1, 1);
      expect(max.x - min.x).toBeGreaterThan(pack.width * 0.85);
      expect(max.x - min.x).toBeLessThan(pack.width * 1.05);
      expect(Array.from(geometry.getAttribute("position").array).every(Number.isFinite)).toBe(true);
      const uv = Array.from(geometry.getAttribute("uv").array);
      expect(Math.min(...uv)).toBeGreaterThanOrEqual(-0.001);
      expect(Math.max(...uv)).toBeLessThanOrEqual(1.001);
    }
  });
});

describe("o café no pé do pacote", () => {
  it("cada moagem é mais fina que a anterior", () => {
    const sizes = [MOUNDS.grossa, MOUNDS.media, MOUNDS.fina, MOUNDS.extra_fina].map(({ grain }) => grain);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(new Set(sizes).size).toBe(4);
  });

  it("o monte é alto no meio e acaba na borda", () => {
    expect(moundHeight(MOUNDS.fina, 0)).toBeCloseTo(MOUNDS.fina.height);
    expect(moundHeight(MOUNDS.fina, MOUNDS.fina.radius * 2)).toBe(0);
  });

  it("grãos e pó ficam no chão, na frente do pacote, e no mesmo lugar toda vez", () => {
    for (const spots of [beanSpots(mel, 1, 0), groundSpots("fina", caramelo, 2, 0)]) {
      expect(spots.every(({ y, z }) => y > 0 && z > 0)).toBe(true);
    }
    expect(beanSpots(mel, 1, 0)).toEqual(beanSpots(mel, 1, 0));
    expect(dice(3)()).toBe(dice(3)());
  });

  it("o grão tem o corte pintado de um lado e as costas do outro", () => {
    const bean = beanGeometry();
    const [position, uv] = [bean.getAttribute("position"), bean.getAttribute("uv")];
    for (let i = 0; i < position.count; i++) if (Math.abs(position.getY(i)) > 0.2) expect(uv.getX(i) < 0.5).toBe(position.getY(i) > 0);
  });

  it("grão, pó e monte têm forma inteira", () => {
    for (const geometry of [beanGeometry(), grainGeometry(), moundGeometry((t) => 1 - t)]) expect(Array.from(geometry.getAttribute("position").array).every(Number.isFinite)).toBe(true);
  });
});

describe("o movimento", () => {
  it("o tempo entre quadros nunca anda para trás nem dá saltos", () => {
    expect(frameTime(1000, 700)).toBe(0);
    expect(frameTime(1000, 1016)).toBeCloseTo(0.016);
    expect(frameTime(1000, 9000)).toBe(0.05);
  });

  it("avisa uma vez só quando o aparelho desenha devagar, e nunca num aparelho bom", () => {
    const [slow, fast] = [vi.fn(), vi.fn()];
    const [watchSlow, watchFast] = [paceWatch(slow), paceWatch(fast)];
    for (let i = 0; i < 100; i++) { watchSlow(110); watchFast(i < 4 ? 400 : 17); }
    expect(slow).toHaveBeenCalledTimes(1);
    expect(fast).not.toHaveBeenCalled();
  });

  it("a mola chega e descansa", () => {
    const spring = new Spring(0, 1);
    for (let i = 0; i < 400; i++) spring.step(0.012);
    expect(spring.value).toBeCloseTo(1, 3);
    expect(spring.resting).toBe(true);
  });

  it("quem é mandado chega ao lugar, e quem fica sem lugar some", () => {
    const crowd = new Crowd(new BoxGeometry(), new MeshStandardMaterial(), 3);
    const seat = { yaw: 0, lean: 0, roll: 0, size: 0.1, y: 0 };
    crowd.send([{ ...seat, x: 1, z: 2 }, { ...seat, x: 3, z: 4 }], () => [0, 1, 0]);
    expect(crowd.moving).toBe(true);
    for (let i = 0; i < 200; i++) crowd.step(0.02);
    expect(crowd.moving).toBe(false);
    expect(crowd.at(0).map((n) => Number(n.toFixed(3)))).toEqual([1, 0, 2, 0.1]);
    expect(crowd.at(2)[3]).toBe(0);
    crowd.send([{ ...seat, x: 1, z: 2 }], () => [0, 1, 0]);
    for (let i = 0; i < 200; i++) crowd.step(0.02);
    expect(crowd.at(1)[3]).toBe(0);
  });
});
