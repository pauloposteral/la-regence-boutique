const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

export function maskCpf(value: string): string {
  return digits(value, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
}

export function maskCep(value: string): string {
  return digits(value, 8).replace(/^(\d{5})(\d)/, "$1-$2");
}

export function maskPhone(value: string): string {
  const d = digits(value, 11);
  if (d.length < 3) return d.length ? `(${d}` : "";
  const split = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}${d.length > split ? `-${d.slice(split)}` : ""}`;
}

/** Quick check for the pages that load first; the forms that charge money use the full schema. */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}
