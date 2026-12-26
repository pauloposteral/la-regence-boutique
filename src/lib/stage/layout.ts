import type { Grind } from "@/lib/grind";

/** Where everything stands on the stage, in heights of the pack. No drawing here: only places, so it can be tested. */

export interface StagePack {
  /** `bag` has four seams (LR Mel); `pouch` is sealed at the sides (LR Caramelo). */
  shape: "bag" | "pouch";
  texture: string;
  width: number;
  depth: number;
  /** Distance between neighbors, in widths of the pack: the wide pouch hides more of the one behind. */
  apart: number;
  /** On a dark color the coffee at the foot needs light on the floor to be seen. */
  lit?: boolean;
  /** How much it is turned when nobody touches it: the side of the bag has art too. */
  rest: number;
}

/** The coffees that were photographed well enough to stand here in three dimensions. */
const STAGE: Record<string, StagePack> = {
  "lr-caramelo-250g": { shape: "pouch", texture: "/images/palco/caramelo-v2.webp", width: 0.656, depth: 0.3, apart: 0.46, lit: true, rest: 0 },
  "lr-mel-500g": { shape: "bag", texture: "/images/palco/mel-v2.webp", width: 0.34, depth: 0.23, apart: 0.72, rest: -0.3 },
};
export const stagePack = (slug: string): StagePack | null => STAGE[slug] ?? null;

export interface Spot { x: number; z: number; yaw: number }

/** More packs than this would hide each other: the number beside the buttons says the rest. */
export const MAX_PACKS = 5;

/** Packs like a small shelf: one in front, the others opening behind it. */
export function packSpots(count: number, { width, apart }: Pick<StagePack, "width" | "apart">): Spot[] {
  const shown = Math.max(1, Math.min(MAX_PACKS, Math.round(count)));
  if (shown === 1) return [{ x: 0, z: 0, yaw: 0 }];
  if (shown === 2) return [{ x: -width * apart * 0.66, z: 0.08, yaw: 0.1 }, { x: width * apart * 0.68, z: -0.12, yaw: -0.14 }];
  const spots: Spot[] = [{ x: 0, z: 0.16, yaw: 0 }];
  for (let i = 1; i < shown; i++) {
    const side = i % 2 === 1 ? -1 : 1;
    const step = Math.ceil(i / 2);
    spots.push({ x: side * width * apart * step, z: 0.16 - 0.24 * step, yaw: -side * 0.17 * step });
  }
  return spots;
}

/** The room the packs take, for the camera to hold all of them with the coffee at their feet. */
export const stageRoom = (count: number, pack: Pick<StagePack, "width" | "apart">) => ({
  half: Math.max(...packSpots(count, pack).map(({ x }) => Math.abs(x))) + pack.width * 0.6,
  top: 1.03,
  bottom: count > 1 ? -0.17 : -0.12,
});

/** The heap is wider than deep: it opened when it was poured. */
export const MOUND_WIDE = 1.2;
export const MOUND_DEEP = 0.85;

export interface Mound { /** Half size of a grain. */ grain: number; grains: number; radius: number; height: number; /** How many times its painting repeats over the heap, so the painted grains have the size of the loose ones. */ weave: number }

/** The paint of the beans (its two sides, next to each other) and of each grind, seen from above. */
export const BEAN_PAINT = "/images/palco/grao.webp";
export const GRIND_PAINT: Record<Exclude<Grind, "graos">, string> = {
  grossa: "/images/palco/po-perto.webp", media: "/images/palco/po.webp", fina: "/images/palco/po.webp", extra_fina: "/images/palco/po.webp",
};

/** What each grind looks like: the same coffee, in smaller and smaller grains. A bean is 1 cm; the pack has 22. */
export const MOUNDS: Record<Exclude<Grind, "graos">, Mound> = {
  grossa: { grain: 0.0082, grains: 900, radius: 0.165, height: 0.08, weave: 0.7 },
  media: { grain: 0.0056, grains: 900, radius: 0.16, height: 0.09, weave: 0.75 },
  fina: { grain: 0.0036, grains: 900, radius: 0.152, height: 0.1, weave: 1.5 },
  extra_fina: { grain: 0.0023, grains: 800, radius: 0.145, height: 0.108, weave: 2.8 },
};

/** The same "random" numbers every time, so the heap does not change shape when the page is drawn again. */
export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Height of the heap at a distance from its middle: steep, with a round top, as poured coffee stays. */
export const moundHeight = ({ radius, height }: Pick<Mound, "radius" | "height">, distance: number) => {
  const t = Math.min(1, distance / radius);
  return height * (1 - t) ** 1.15 * (1 + 0.55 * t);
};

export interface Seat { x: number; y: number; z: number; size: number; yaw: number; lean: number; roll: number }

/** In front of the pack and a little to the right, so it does not hide the art. */
export const moundPlace = (mound: Mound, pack: Pick<StagePack, "width" | "depth">, count: number, front: number) => ({ x: pack.width * (count > 1 ? 0.1 : 0.32), z: front + pack.depth / 2 + mound.radius * 0.7 });

/** The loose grains over the heap and around it. */
export function groundSpots(grind: Exclude<Grind, "graos">, pack: Pick<StagePack, "width" | "depth">, count: number, front: number): Seat[] {
  const mound = MOUNDS[grind];
  const roll = dice(97);
  const { x: cx, z: cz } = moundPlace(mound, pack, count, front);
  return Array.from({ length: mound.grains }, (_, i) => {
    // One in ten falls outside of the heap, as on any counter.
    const loose = i % 10 === 0;
    const distance = loose ? mound.radius * (0.95 + roll() * roll() * 0.8) : mound.radius * Math.sqrt(roll());
    const angle = roll() * Math.PI * 2;
    const size = mound.grain * (0.75 + roll() * 0.6);
    return { x: cx + Math.cos(angle) * distance * MOUND_WIDE, z: cz + Math.sin(angle) * distance * MOUND_DEEP, y: (loose ? 0 : moundHeight(mound, distance)) + size * 0.4, size, yaw: roll() * 6.28, lean: roll() * 6.28, roll: roll() * 6.28 };
  });
}

/** Beans around the foot of the pack: most in front, some lying on others, each with a side up. */
export function beanSpots(pack: Pick<StagePack, "width" | "depth">, count: number, front: number): Seat[] {
  const roll = dice(41);
  const size = 0.031;
  const seats: Seat[] = [];
  const total = 34;
  for (let i = 0; seats.length < total && i < 900; i++) {
    const second = seats.length > 26;
    const near = second ? 0.5 : 1;
    const x = (count > 1 ? 0 : pack.width * 0.3) + (roll() + roll() - 1) * pack.width * 0.95 * near;
    const z = front + pack.depth / 2 + 0.05 + roll() * 0.2 * near;
    // On the floor two beans do not take the same place.
    if (!second && seats.some((seat) => Math.hypot(seat.x - x, (seat.z - z) * 1.1) < size * 1.55)) continue;
    const faceUp = roll() > 0.45;
    seats.push({ x, z, y: size * (second ? 1.05 : 0.42), size: size * (0.88 + roll() * 0.24), yaw: roll() * 6.28, lean: (faceUp ? 0 : Math.PI) + (roll() - 0.5) * (second ? 1.1 : 0.5), roll: (roll() - 0.5) * (second ? 1 : 0.4) });
  }
  return seats;
}
