import type { Tone } from "./tones";

/** The corner of the café where the coffee stands, painted at Higgsfield in the color of its pack: wide for the phone, tall for the computer. The shade is where the words go. */
export const SETS: Partial<Record<Tone, { name: string; shade: string }>> = {
  leaf: { name: "canto-verde-v3", shade: "163 45% 8%" },
  cherry: { name: "canto-cereja-v3", shade: "345 60% 9%" },
  marigold: { name: "canto-amarelo-v3", shade: "24 72% 11%" },
};

/** What is written over a corner, whatever its color: it is always in the shade. */
export const ON_SET = { title: "text-label", text: "text-cream-100" } as const;
export const hasSet = (tone: Tone) => tone in SETS;
