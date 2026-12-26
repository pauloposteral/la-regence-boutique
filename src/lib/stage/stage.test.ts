import { existsSync } from "node:fs";
import { BoxGeometry, Box3, MeshStandardMaterial, PerspectiveCamera, Vector3, type BufferGeometry } from "three";
import { describe, expect, it, vi } from "vitest";
import { BOARD_REPEAT, flapShape, paperGeometry } from "./board";
import { Crowd } from "./crowd";
import { bagGeometry, beanGeometry, grainGeometry, pouchGeometry } from "./geometry";
import { BEAN_PAINT, BOX, BOX_ASIDE, BOX_FOOT, BOX_PAINT, BOX_ROOM, BOX_SURFACE, CLUB_KINDS, FAR_BEANS, HEAPS, HEAP_PAINT, MAX_IN_BOX, SURPRISES, boxSpots, farSeats, kindAt, MAX_PACKS, MOUNDS, beanSpots, dice, groundSpots, moundHeight, packFoot, packSpots, stagePack, stageRoom, trailSpots, type StageFrame, type StagePack } from "./layout";
import { Spring, frameTime, paceWatch } from "./spring";
import { floorUnder, sharpness, viewOf } from "./view";

const mel = stagePack("lr-mel-500g") as StagePack;
const caramelo = stagePack("lr-caramelo-250g") as StagePack;
const sizeOf = (geometry: BufferGeometry) => { geometry.computeBoundingBox(); return geometry.boundingBox as Box3; };

describe("os pacotes no palco", () => {
  it("só os cafés fotografados têm palco, e tudo o que eles mostram está pintado no site", () => {
    expect(stagePack("cafe-que-nao-existe")).toBeNull();
    const paints = [mel, caramelo].flatMap((pack) => [pack.texture, pack.surface, pack.taste.paint]);
    for (const paint of [...paints, BEAN_PAINT, HEAP_PAINT, ...Object.values(BOX_SURFACE)]) expect(existsSync(`public${paint}`), paint).toBe(true);
    expect(new Set(HEAPS)).toEqual(new Set(Object.keys(MOUNDS)));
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
    for (const spots of [beanSpots(packFoot(mel, 1)), groundSpots("fina", packFoot(caramelo, 2))]) {
      expect(spots.every(({ y, z }) => y > 0 && z > 0)).toBe(true);
    }
    expect(beanSpots(packFoot(mel, 1))).toEqual(beanSpots(packFoot(mel, 1)));
    expect(dice(3)()).toBe(dice(3)());
  });

  it("o grão tem o corte pintado de um lado e as costas do outro", () => {
    const bean = beanGeometry();
    const [position, uv] = [bean.getAttribute("position"), bean.getAttribute("uv")];
    for (let i = 0; i < position.count; i++) if (Math.abs(position.getY(i)) > 0.2) expect(uv.getX(i) < 0.5).toBe(position.getY(i) > 0);
  });

  it("grão e pó têm forma inteira", () => {
    for (const geometry of [beanGeometry(), grainGeometry()]) expect(Array.from(geometry.getAttribute("position").array).every(Number.isFinite)).toBe(true);
  });
});

describe("o café que sai do quadro", () => {
  /** The purchase window on an iPhone 17 Pro Max: the canvas goes 36 px above the green and 56 px below it. */
  const phone: StageFrame = { width: 440, height: 350, left: 16 / 440, top: 0.02, right: 220 / 440, bottom: 282 / 350, color: { right: 1, bottom: 294 / 350 }, words: 176 / 440 };
  const computer: StageFrame = {
    width: 576, height: 736, left: 32 / 576, top: 0.05, right: 352 / 576, bottom: 0.76, color: { right: 384 / 576, bottom: 1 }, words: 176 / 576,
    // The name on the color; at its side, the choices with the two links, and the bar with the button.
    keep: [{ left: 32 / 576, top: 0.84, right: 260 / 576, bottom: 0.96 }, { left: 424 / 576, top: 0.14, right: 1, bottom: 0.67 }, { left: 424 / 576, top: 0.9, right: 1, bottom: 0.97 }],
  };
  const small: StageFrame = { ...phone, width: 320, height: 240, left: 16 / 320, right: 160 / 320, bottom: 172 / 240, color: { right: 1, bottom: 184 / 240 }, words: 176 / 320 };
  const rise = 0.23;
  const onScreen = (frame: StageFrame, pack: StagePack, packs: number) => {
    const room = stageRoom(packs, pack);
    const view = viewOf(frame, room, room.half, rise);
    const camera = new PerspectiveCamera(24, view.width / view.height, 0.1, 40);
    camera.position.set(0, view.y, view.z);
    camera.lookAt(0, view.middle, 0);
    camera.setViewOffset(view.width, view.height, -frame.left * frame.width, -frame.top * frame.height, frame.width, frame.height);
    camera.updateMatrixWorld();
    return { view, room, see: (x: number, y: number, z: number) => { const at = new Vector3(x, y, z).project(camera); return { x: ((at.x + 1) / 2) * frame.width, y: ((1 - at.y) / 2) * frame.height }; } };
  };

  it("acha no chão o ponto que está embaixo de cada ponto da tela", () => {
    const { view, see } = onScreen(phone, caramelo, 1);
    for (const [x, y] of [[40, 290], [300, 340], [200, 260]]) {
      const spot = floorUnder(view, phone, x, y);
      if (!spot) throw new Error("no floor");
      const back = see(spot.x, 0, spot.z);
      expect(back.x).toBeCloseTo(x, 3);
      expect(back.y).toBeCloseTo(y, 3);
    }
    expect(floorUnder(view, phone, 200, -900)).toBeNull();
  });

  it.each([["celular grande", phone], ["celular pequeno", small], ["computador", computer]] as const)("no %s, alguns grãos param fora da cor, nenhum sobre as palavras nem cortado", (_, frame) => {
    for (const pack of [caramelo, mel]) for (const packs of [1, 3, 5]) {
      const { room, see } = onScreen(frame, pack, packs);
      const seats = farSeats({ frame, room, rise }, packFoot(pack, packs)).map(({ x, z }) => see(x, 0, z));
      expect(seats.length).toBeGreaterThan(FAR_BEANS * 0.6);
      const edge = { x: (frame.color?.right ?? 1) * frame.width, y: (frame.color?.bottom ?? 1) * frame.height };
      expect(seats.filter(({ x, y }) => x > edge.x + 2 || y > edge.y + 2).length).toBeGreaterThanOrEqual(4);
      for (const { x, y } of seats) {
        expect(x).toBeGreaterThan(8); expect(x).toBeLessThan(frame.width - 2);
        expect(y).toBeLessThan(frame.height - 6);
        for (const { left, top, right, bottom } of frame.keep ?? []) expect(x > left * frame.width && x < right * frame.width && y > top * frame.height && y < bottom * frame.height).toBe(false);
        if (y > edge.y + 18) expect(x).toBeGreaterThanOrEqual((frame.words ?? 0) * frame.width - 0.01);
      }
    }
  });

  it("o pó também passa da borda, e só até a linha dos passos", () => {
    const { room, see } = onScreen(phone, caramelo, 1);
    const ys = trailSpots("media", { frame: phone, room, rise }, packFoot(caramelo, 1)).map(({ x, z }) => see(x, 0, z).y);
    expect(ys.some((y) => y > 296)).toBe(true);
    expect(Math.max(...ys)).toBeLessThan(294 + 18);
  });

  it("sem cor em volta, como na página do café, nada sai do palco", () => {
    const sight = { frame: { ...phone, color: undefined }, room: stageRoom(1, mel), rise };
    expect(farSeats(sight, packFoot(mel, 1))).toEqual([]);
    expect(trailSpots("fina", sight, packFoot(mel, 1))).toEqual([]);
  });
});

describe("a nitidez", () => {
  it("o palco pequeno do celular fica tão nítido quanto a tela, e o grande do computador não passa do limite", () => {
    expect(sharpness(360, 280, 3)).toBe(3);
    expect(sharpness(440, 350, 4)).toBe(3);
    expect(sharpness(390, 355, 1)).toBe(1);
    const big = sharpness(1200, 900, 2);
    expect(big ** 2 * 1200 * 900).toBeLessThanOrEqual(1_700_001);
    expect(sharpness(4000, 3000, 2)).toBe(1);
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

describe("a caixa do Clube", () => {
  const seat = { "lr-caramelo-250g": caramelo, "lr-mel-500g": mel } as const;

  it("tudo o que ela mostra está pintado no site", () => {
    for (const paint of Object.values(BOX_PAINT)) expect(existsSync(`public${paint}`)).toBe(true);
  });

  it.each([1, 2, 3])("no plano de %i, os pacotes cabem dentro dela sem encostar um no outro", (count) => {
    const spots = boxSpots(count);
    expect(spots).toHaveLength(count);
    for (const kind of CLUB_KINDS) {
      const { width, depth } = seat[kind];
      for (const { x, z } of spots) {
        expect(Math.abs(x) + width / 2).toBeLessThan(BOX.width / 2 - BOX.board);
        expect(Math.abs(z) + depth / 2).toBeLessThan(BOX.depth / 2 - BOX.board);
      }
      for (const [i, a] of spots.entries()) for (const b of spots.slice(i + 1)) expect(Math.abs(a.x - b.x) >= width || Math.abs(a.z - b.z) >= depth).toBe(true);
    }
  });

  it("não mostra mais pacotes do que o maior plano, nem uma caixa vazia", () => {
    expect(boxSpots(9)).toHaveLength(MAX_IN_BOX);
    expect(boxSpots(0)).toHaveLength(1);
  });

  it("o café escolhido fica em todos os pacotes; a surpresa mistura os cafés e termina como começou", () => {
    for (const place of [0, 1, 2]) expect(kindAt("lr-mel-500g", place, 1)).toBe("lr-mel-500g");
    expect(new Set([0, 1].map((place) => kindAt(null, place, 0)))).toEqual(new Set(CLUB_KINDS));
    expect(kindAt(null, 0, 1)).not.toBe(kindAt(null, 0, 0));
    expect([0, 1, 2].map((place) => kindAt(null, place, SURPRISES))).toEqual([0, 1, 2].map((place) => kindAt(null, place, 0)));
  });

  it("o café solto fica do lado de fora, e a câmera segura a caixa com ele", () => {
    for (const { x } of [...beanSpots(BOX_FOOT), ...groundSpots("grossa", BOX_FOOT)]) {
      expect(x).toBeGreaterThan(BOX.width / 2);
      expect(x + BOX_ASIDE).toBeLessThan(BOX_ROOM.half + 0.1);
    }
    expect(BOX_ROOM.half).toBeGreaterThan(BOX.width / 2 - BOX_ASIDE);
    expect(BOX_ROOM.top).toBeGreaterThan(BOX.wall + BOX.depth * Math.sin(BOX.open));
  });

  it("o papel de seda enche a caixa sem atravessar o papelão, e cabe embaixo da tampa fechada", () => {
    const { min, max } = sizeOf(paperGeometry());
    expect(max.x - min.x).toBeGreaterThan((BOX.width - BOX.board * 2) * 0.96);
    expect(max.x).toBeLessThanOrEqual(BOX.width / 2 - BOX.board);
    expect(max.z).toBeLessThanOrEqual(BOX.depth / 2 - BOX.board);
    expect(min.y).toBeGreaterThan(BOX.board);
    expect(max.y).toBeGreaterThan(BOX.wall);
  });

  it("a aba da tampa tem o tamanho pedido e o corte para o dedo", () => {
    const points = flapShape(1.5, 0.27, 0.09, 0.07).getPoints(12);
    expect(Math.max(...points.map(({ x }) => Math.abs(x)))).toBeCloseTo(0.75);
    expect(Math.max(...points.map(({ y }) => y))).toBeCloseTo(0.27);
    expect(points.some(({ x, y }) => Math.abs(x) < 0.02 && y > 0.15 && y < 0.22)).toBe(true);
    // The wave of the board fits its thickness, or the edge would show half of it.
    expect((1 / BOX.board) % 1).toBeCloseTo(0);
    expect(BOARD_REPEAT * BOX.width).toBeLessThan(1);
  });
});
