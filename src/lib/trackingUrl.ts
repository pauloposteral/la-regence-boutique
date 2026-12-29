/** A carrier's link is optional. Do not guess a carrier from a generic reference. */
export function safeTrackingUrl(value: string | null | undefined): string | null {
  if (!value || !/^https:\/\//i.test(value.trim())) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function parcelUrl(code: string, supplied?: string | null): string | null {
  if (supplied?.trim()) return safeTrackingUrl(supplied);
  const postal = code.trim().toUpperCase();
  return /^[A-Z]{2}\d{9}BR$/.test(postal) ? "https://www.linkcorreios.com.br/?id=" + postal : null;
}
