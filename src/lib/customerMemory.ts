import type { CheckoutForm } from "@/components/checkout/types";

// Older shared records have no reliable owner, so never use them to fill a new checkout.
const keyFor = (ownerId?: string) => ownerId ? "lr-comprador-account-" + ownerId : "lr-comprador-guest-v2";
const SIX_MONTHS_MS = 182 * 24 * 60 * 60 * 1000;
/** WHY no CPF: it is an identity number, and this copy stays readable on a borrowed phone. */
const FIELDS = ["nome", "email", "telefone", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "estado"] as const;

export type RememberedCustomer = Partial<Pick<CheckoutForm, (typeof FIELDS)[number]>>;

/** "device" only after the customer ticks "lembrar de mim neste aparelho"; "visit" goes away with the tab. */
type Place = "device" | "visit";
const storage = (place: Place) => (place === "device" ? localStorage : sessionStorage);

export function rememberCustomer(form: CheckoutForm, place: Place, ownerId?: string): void {
  const kept = Object.fromEntries(FIELDS.map((field) => [field, form[field]]));
  try { storage(place).setItem(keyFor(ownerId), JSON.stringify({ ...kept, savedAt: Date.now() })); } catch (error: unknown) { console.warn("[compra] dados não guardados", error); }
}

export function forgetCustomer(ownerId?: string): void {
  try { localStorage.removeItem(keyFor(ownerId)); sessionStorage.removeItem(keyFor(ownerId)); } catch (error: unknown) { console.warn("[compra] dados não apagados", error); }
}

/** Whether the customer asked this device to remember; what was typed only in this visit does not count as a yes. */
export const isRememberedHere = (ownerId?: string): boolean => recallFrom("device", ownerId) !== null;

/** What this visit typed wins over what the device remembers. */
export function recallCustomer(ownerId?: string): RememberedCustomer | null {
  return recallFrom("visit", ownerId) ?? recallFrom("device", ownerId);
}

function recallFrom(place: Place, ownerId?: string): RememberedCustomer | null {
  try {
    const saved = JSON.parse(storage(place).getItem(keyFor(ownerId)) ?? "null") as Record<string, unknown> | null;
    if (!saved) return null;
    if (typeof saved.savedAt !== "number" || Date.now() - saved.savedAt > SIX_MONTHS_MS) { storage(place).removeItem(keyFor(ownerId)); return null; }
    return Object.fromEntries(FIELDS.filter((field) => typeof saved[field] === "string" && saved[field]).map((field) => [field, saved[field]]));
  } catch { return null; } // Blocked storage or someone else's value: the customer types it again.
}
