/** Everything that moves in the store asks here first. */

const matches = (query: string) => typeof window.matchMedia === "function" && window.matchMedia(query).matches;

/** Who asked the phone for less motion gets the same store, standing still. */
export const calm = () => matches("(prefers-reduced-motion: reduce)");

/** A mouse, and not a finger. */
export const hasPointer = () => matches("(hover: hover) and (pointer: fine)");
