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

/**
 * Height in meters of the packs that the customer can see on the table, by the camera of the phone.
 * WHY only estimated: nobody measured the real ones yet. These are the sizes where the coffee of each pack fits its shape. Paulo's ruler replaces them,
 * and then `scripts/stage/ar/export.py` writes the models again.
 */
export const TABLE_PACKS: Readonly<Record<string, number>> = { "lr-caramelo-250g": 0.22, "lr-mel-500g": 0.3 };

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

/** Where the coffee goes at the foot of something: the middle of the heap and of the beans, how far the beans go to each side, and where the floor is free. `wall`: something stands at the left of it, and what would fall there rolls back. */
export interface Foot { heap: number; beans: { x: number; spread: number }; edge: number; wall?: number }

const outside = (x: number, { wall }: Foot) => (wall !== undefined && x < wall ? 2 * wall - x : x);

/** In front of the packs and, when there is only one, a little to the right, so it does not hide the art. */
export function packFoot({ width, depth, apart }: Pick<StagePack, "width" | "depth" | "apart">, count: number): Foot {
  const alone = count <= 1;
  return { heap: width * (alone ? 0.32 : 0.1), beans: { x: alone ? width * 0.3 : 0, spread: width * 0.95 }, edge: packSpots(count, { width, apart })[0].z + depth / 2 };
}

export const moundPlace = (mound: Mound, foot: Foot) => ({ x: foot.heap, z: foot.edge + mound.radius * 0.7 });

/** The loose grains over the heap and around it. */
export function groundSpots(grind: Exclude<Grind, "graos">, foot: Foot): Seat[] {
  const mound = MOUNDS[grind];
  const roll = dice(97);
  const { x: cx, z: cz } = moundPlace(mound, foot);
  return Array.from({ length: mound.grains }, (_, i) => {
    // One in ten falls outside of the heap, as on any counter.
    const loose = i % 10 === 0;
    const distance = loose ? mound.radius * (0.95 + roll() * roll() * 0.8) : mound.radius * Math.sqrt(roll());
    const angle = roll() * Math.PI * 2;
    const size = mound.grain * (0.75 + roll() * 0.6);
    return { x: outside(cx + Math.cos(angle) * distance * MOUND_WIDE, foot), z: cz + Math.sin(angle) * distance * MOUND_DEEP, y: (loose ? 0 : moundHeight(mound, distance)) + size * 0.4, size, yaw: roll() * 6.28, lean: roll() * 6.28, roll: roll() * 6.28 };
  });
}

/** Beans on the floor: most in front, some lying on others, each with a side up. */
export function beanSpots(foot: Foot): Seat[] {
  const roll = dice(41);
  const size = 0.031;
  const seats: Seat[] = [];
  const total = 34;
  for (let i = 0; seats.length < total && i < 900; i++) {
    const second = seats.length > 26;
    const near = second ? 0.5 : 1;
    const x = outside(foot.beans.x + (roll() + roll() - 1) * foot.beans.spread * near, foot);
    const z = foot.edge + 0.05 + roll() * 0.2 * near;
    // On the floor two beans do not take the same place.
    if (!second && seats.some((seat) => Math.hypot(seat.x - x, (seat.z - z) * 1.1) < size * 1.55)) continue;
    const faceUp = roll() > 0.45;
    seats.push({ x, z, y: size * (second ? 1.05 : 0.42), size: size * (0.88 + roll() * 0.24), yaw: roll() * 6.28, lean: (faceUp ? 0 : Math.PI) + (roll() - 0.5) * (second ? 1.1 : 0.5), roll: (roll() - 0.5) * (second ? 1 : 0.4) });
  }
  return seats;
}

/**
 * The box of the club, open: the kraft mailer of the photos of the store, in heights of a pack of 250 g.
 * WHY nothing is printed on it: nobody photographed the real one yet, and the customer would wait for a print that may not come.
 */
export const BOX = {
  width: 1.54, depth: 0.94, wall: 0.34, board: 0.02,
  /** How far the lid goes when it opens, in radians. */ open: 1.94,
  /** Length of the flap in front of the lid and of the two at its sides. */ flap: 0.27, ear: 0.16,
  /** Where the packs stand: on the paper, so their whole art is over the wall. */ floor: 0.2,
} as const;
export const MAX_IN_BOX = 3;

/** One pack in the middle, two side by side, and the third in front of them. */
export function boxSpots(count: number): Spot[] {
  const shown = Math.max(1, Math.min(MAX_IN_BOX, Math.round(count)));
  if (shown === 1) return [{ x: 0, z: 0, yaw: 0 }];
  const back = shown === 3 ? -0.2 : -0.04;
  const sides: Spot[] = [{ x: -0.35, z: back, yaw: 0.05 }, { x: 0.35, z: back, yaw: -0.05 }];
  return shown === 2 ? sides : [...sides, { x: 0.01, z: 0.17, yaw: 0.02 }];
}

/** On the floor at the right of the box, near its front, where the cup is in the photo. */
export const BOX_FOOT: Foot = { heap: 1.01, beans: { x: 1.03, spread: 0.26 }, edge: 0.2, wall: BOX.width / 2 + 0.02 };

/** How far the box goes to the left, so that it is in the middle together with the coffee beside it. */
export const BOX_ASIDE = -0.19;
/** What the camera holds: the box, the lid behind it, and the coffee. */
export const BOX_ROOM = { half: 1.08, top: 1.54, bottom: -0.32 } as const;

/** The coffee of a pack in the box. The surprise of the month goes through the ones there are. */
export type ClubCoffeeKind = "lr-caramelo-250g" | "lr-mel-500g";
export const CLUB_KINDS: readonly ClubCoffeeKind[] = ["lr-caramelo-250g", "lr-mel-500g"];
export const isClubKind = (slug: string): slug is ClubCoffeeKind => CLUB_KINDS.some((kind) => kind === slug);
export const kindAt = (coffee: ClubCoffeeKind | null, place: number, round: number): ClubCoffeeKind => coffee ?? CLUB_KINDS[(place + round) % CLUB_KINDS.length];

/** The surprise changes coffees this many times after each choice, and then it rests as it began. */
export const SURPRISES = 2;

/** The paint of the box. The bag of LR Mel comes here without its weight: the photographed one has 500 g, and the club sends 250 g. */
export const BOX_PAINT = { board: "/images/palco/papelao.webp", paper: "/images/palco/papel-de-seda.webp", "lr-caramelo-250g": "/images/palco/caramelo-v2.webp", "lr-mel-500g": "/images/palco/mel-clube.webp" } as const;
