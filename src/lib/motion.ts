/** Everything that moves in the store asks here first. */

const matches = (query: string) => typeof window.matchMedia === "function" && window.matchMedia(query).matches;

/** Who asked the phone for less motion gets the same store, standing still. */
export const calm = () => matches("(prefers-reduced-motion: reduce)");

/** A mouse, and not a finger. */
export const hasPointer = () => matches("(hover: hover) and (pointer: fine)");

/** Data saving or a 2G signal: nothing that was not asked for comes down. */
export function savesData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return Boolean(connection?.saveData) || /2g/.test(connection?.effectiveType ?? "");
}
