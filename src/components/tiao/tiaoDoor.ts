import { useSyncExternalStore } from "react";

/**
 * Whether the Tião is talking. WHY outside React state: he is called from the menu at the bottom, from the bar
 * of the product and from his own button, which live in different corners of the page.
 */
let open = false;
const listeners = new Set<() => void>();

export function setTiaoOpen(next: boolean): void {
  if (next === open) return;
  open = next;
  listeners.forEach((notify) => notify());
}
export const openTiao = () => setTiaoOpen(true);

export function useTiaoOpen(): boolean {
  return useSyncExternalStore((notify) => { listeners.add(notify); return () => { listeners.delete(notify); }; }, () => open, () => false);
}
