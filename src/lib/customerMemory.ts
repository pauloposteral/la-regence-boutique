import type { CheckoutForm } from "@/components/checkout/types";

const KEY = "lr-comprador";
const SIX_MONTHS_MS = 182 * 24 * 60 * 60 * 1000;
/** WHY no CPF: it is an identity number, and this copy stays readable on a borrowed phone. */
const FIELDS = ["nome", "email", "telefone", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "estado"] as const;

export type RememberedCustomer = Partial<Pick<CheckoutForm, (typeof FIELDS)[number]>>;

/** "device" only after the customer ticks "lembrar de mim neste aparelho"; "visit" goes away with the tab. */
type Place = "device" | "visit";
const storage = (place: Place) => (place === "device" ? localStorage : sessionStorage);

export function rememberCustomer(form: CheckoutForm, place: Place): void {
  const kept = Object.fromEntries(FIELDS.map((field) => [field, form[field]]));
  try { storage(place).setItem(KEY, JSON.stringify({ ...kept, savedAt: Date.now() })); } catch (error: unknown) { console.warn("[compra] dados não guardados", error); }
}

export function forgetCustomer(): void {
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (error: unknown) { console.warn("[compra] dados não apagados", error); }
}

/** Whether the customer asked this device to remember; what was typed only in this visit does not count as a yes. */
export const isRememberedHere = (): boolean => recallFrom("device") !== null;

/** What this visit typed wins over what the device remembers. */
export function recallCustomer(): RememberedCustomer | null {
  return recallFrom("visit") ?? recallFrom("device");
}

function recallFrom(place: Place): RememberedCustomer | null {
  try {
    const saved = JSON.parse(storage(place).getItem(KEY) ?? "null") as Record<string, unknown> | null;
    if (!saved) return null;
    if (typeof saved.savedAt !== "number" || Date.now() - saved.savedAt > SIX_MONTHS_MS) { storage(place).removeItem(KEY); return null; }
    return Object.fromEntries(FIELDS.filter((field) => typeof saved[field] === "string" && saved[field]).map((field) => [field, saved[field]]));
  } catch { return null; } // Blocked storage or someone else's value: the customer types it again.
}
