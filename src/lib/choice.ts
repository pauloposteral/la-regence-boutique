import { cn } from "./utils";

const FOCUS = "cursor-pointer font-body transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[hsl(var(--focus))]";

/** One look for every "choose one" of the store. Gold means chosen, here and nowhere else. */
export const choiceRow = (selected: boolean, extra = "") =>
  cn(FOCUS, "rounded-xl border bg-card", selected ? "border-gold-ink bg-gold/20 shadow-[inset_0_0_0_1px_hsl(var(--gold-ink))]" : "border-cream-600 hover:border-gold-ink", extra);

export const choicePill = (selected: boolean, extra = "") =>
  cn(FOCUS, "flex min-h-11 items-center rounded-full border px-4 text-[15px] font-medium text-brown-dark", selected ? "border-gold-ink bg-gold/30 shadow-[inset_0_0_0_1px_hsl(var(--gold-ink))]" : "border-cream-600 bg-card hover:border-gold-ink", extra);
