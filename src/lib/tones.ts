/** The colors of the pack as grounds, each with the text that reads on it. One subject keeps one color through the whole store. */
export type Tone = "marigold" | "leaf" | "plum" | "cherry";

export const TONES: Record<Tone, { ground: string; title: string; text: string; branch: string; soft: string; ink: string }> = {
  marigold: { ground: "bg-marigold", title: "text-plum", text: "text-plum", branch: "text-leaf", soft: "bg-marigold-soft", ink: "text-gold-ink" },
  leaf: { ground: "bg-leaf", title: "text-label", text: "text-cream-100", branch: "text-[hsl(var(--leaf-light))]", soft: "bg-leaf-soft", ink: "text-leaf" },
  plum: { ground: "bg-plum", title: "text-label", text: "text-cream-100", branch: "text-[hsl(var(--leaf-light))]", soft: "bg-plum-soft", ink: "text-plum" },
  cherry: { ground: "bg-cherry", title: "text-label", text: "text-cream-100", branch: "text-leaf", soft: "bg-cherry-soft", ink: "text-cherry" },
};
