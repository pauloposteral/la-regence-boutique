export const MAX_ITEM_QUANTITY = 99;

export interface SanitizableCartItem {
  produtoId: string;
  varianteId?: string;
  quantidade: number;
  preco: number;
  precoPromocional?: number;
}

const keyOf = (i: { produtoId: string; varianteId?: string }) => `${i.produtoId}-${i.varianteId || "default"}`;

/** Clamp a quantity to an integer 1..99; returns null when unusable. */
export function sanitizeQuantity(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const q = Math.floor(n);
  if (q < 1) return null;
  return Math.min(q, MAX_ITEM_QUANTITY);
}

/** Drop corrupted items, clamp quantities and collapse duplicates. */
export function sanitizeCartItems<T extends SanitizableCartItem>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, T>();
  for (const it of raw as T[]) {
    if (!it || typeof it !== "object" || typeof it.produtoId !== "string" || !it.produtoId) continue;
    if (typeof it.preco !== "number" || !Number.isFinite(it.preco) || it.preco < 0) continue;
    const q = sanitizeQuantity(it.quantidade);
    if (q === null) continue;
    const k = keyOf(it);
    const prev = map.get(k);
    map.set(k, { ...(prev ?? it), quantidade: Math.max(prev?.quantidade ?? 0, q) });
  }
  return Array.from(map.values());
}

/** Merge device + account carts without summing (re-logins must never multiply). */
export function mergeCarts<T extends SanitizableCartItem>(remote: unknown, local: unknown): T[] {
  const r = sanitizeCartItems<T>(remote);
  const l = sanitizeCartItems<T>(local);
  return sanitizeCartItems<T>([...r, ...l]);
}

export function formatItemCount(n: number): string {
  return n > MAX_ITEM_QUANTITY ? `${MAX_ITEM_QUANTITY}+` : String(n);
}
