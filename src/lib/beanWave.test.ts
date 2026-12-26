import { describe, expect, it } from "vitest";
import { MAX_BEANS, TUMBLE, moveBean, type RainBean } from "./beanRain";
import { edgeAt, waveOf } from "./beanWave";

const bean = (own: Partial<RainBean> = {}): RainBean => ({ x: 50, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, roll: 0, rolling: 1, size: 20, skin: 0, age: 0, wait: 0, ...own });
const half = () => 0.5;

describe("os grãos que vêm com a página nova", () => {
  it("a borda começa parada, passa pelo meio na metade do tempo e termina no fim", () => {
    expect(edgeAt(0)).toBe(0);
    expect(edgeAt(0.5)).toBeCloseTo(0.5);
    expect(edgeAt(1)).toBe(1);
    expect(edgeAt(-3)).toBe(0);
    expect(edgeAt(9)).toBe(1);
  });

  it.each([[390, 844], [1440, 900]])("em %i × %i todos saem de dentro da tela, cabem no limite e usam grãos que existem", (width, height) => {
    for (const back of [false, true]) {
      const beans = waveOf(width, height, back);
      expect(beans.length).toBeLessThanOrEqual(MAX_BEANS);
      for (const { x, y, skin, wait } of beans) {
        expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(width);
        expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(height);
        expect(skin).toBeLessThan(TUMBLE.beans);
        expect(wait).toBeLessThan(0.6);
      }
    }
  });

  it("indo, a página entra pela direita e joga os grãos para a esquerda; voltando, o contrário", () => {
    const [on, back] = [waveOf(400, 800, false, half), waveOf(400, 800, true, half)];
    expect(on.every(({ vx }) => vx < 0)).toBe(true);
    expect(back.every(({ vx }) => vx > 0)).toBe(true);
    expect(on[0].x).toBeGreaterThan(on[on.length - 1].x);
    expect(back[0].x).toBeLessThan(back[back.length - 1].x);
  });
});

describe("o grão no ar", () => {
  it("espera a vez parado", () => {
    const one = bean({ wait: 0.1 });
    expect(moveBean(one, [], 500, 0.016)).toBe(true);
    expect([one.x, one.y, one.age]).toEqual([50, 0, 0]);
  });

  it("bate no que está na página, pula e rola para o lado mais perto", () => {
    const one = bean({ x: 70, y: 88, vy: 900 });
    moveBean(one, [{ left: 0, right: 100, top: 100 }], 500, 0.016);
    expect(one.vy).toBeLessThan(0);
    expect(one.vx).toBeGreaterThan(0);
    expect(one.y + one.size * 0.3).toBeLessThanOrEqual(100);
  });

  it("some quando passa do chão ou fica velho demais", () => {
    expect(moveBean(bean({ y: 530 }), [], 500, 0.016)).toBe(false);
    expect(moveBean(bean({ age: 9 }), [], 500, 0.016)).toBe(false);
  });
});
