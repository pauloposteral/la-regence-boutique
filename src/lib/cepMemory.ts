const KEY = "lr-cep";

/**
 * The CEP typed on a coffee page, so nobody types it twice in the same visit.
 * WHY sessionStorage: it is a piece of someone's address; it goes away when the tab closes.
 */
export function rememberCep(digits: string): void {
  if (!/^\d{8}$/.test(digits)) return;
  try { sessionStorage.setItem(KEY, digits); } catch (error: unknown) { console.warn("[cep] não guardado", error); }
}

export function recallCep(): string {
  try {
    const saved = sessionStorage.getItem(KEY) ?? "";
    return /^\d{8}$/.test(saved) ? saved : "";
  } catch { return ""; } // Blocked storage: the customer types it again.
}
