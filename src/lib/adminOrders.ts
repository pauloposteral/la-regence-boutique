import { plain } from "./address";
import { maskCep } from "./masks";
import { fromCents } from "./money";
import { amountCents } from "../../supabase/functions/_shared/checkoutAmounts";
import type { StatusPedido } from "./orderStatus";

export const storeZone = "America/Sao_Paulo";
const dayFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: storeZone, year: "numeric", month: "2-digit", day: "2-digit",
});
export const storeDay = (instant: string | Date) => dayFormat.format(new Date(instant));

// Dates are local calendar keys. Perform day arithmetic in UTC to avoid the device's time zone.
export function shiftDay(day: string, delta: number) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function storePeriod(to: string, days: number, start?: string) {
  const from = start || shiftDay(to, 1 - days);
  const length = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  return { from, to, previous: shiftDay(from, -length), length };
}

// Operational sales by current status and order date, not gateway settlement.
const sales = new Set<string>([
  "confirmado", "pago", "preparando", "torrando", "embalando", "enviado", "saiu_para_entrega", "entregue",
] satisfies StatusPedido[]);
export const isSale = (status: string) => sales.has(status);

export function salesSummary(orders: ReadonlyArray<{ status: string; total: unknown }>) {
  let cents = 0, count = 0;
  for (const order of orders) {
    if (!isSale(order.status)) continue;
    cents += amountCents(order.total);
    count++;
  }
  return { revenue: fromCents(cents), count, average: count ? fromCents(Math.round(cents / count)) : 0 };
}

function fields(value: unknown) {
  let data = value;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch { data = null; }
  }
  return (key: string) => {
    const field = data && typeof data === "object" ? (data as Record<string, unknown>)[key] : null;
    return typeof field === "string" || typeof field === "number" ? String(field).trim().replace(/\s+/g, " ") : "";
  };
}

type OrderContact = { id: string; order_number: number | null; email_visitante: string | null; endereco_entrega: unknown };
export function matchesOrder(order: OrderContact, input: string) {
  const query = plain(input).replace(/^#\s*/, "");
  if (!query) return true;
  if (/^[a-f0-9]{8}$/.test(query)) return order.id.toLowerCase().startsWith(query) || String(order.order_number) === query;
  if (input.trimStart().startsWith("#")) return String(order.order_number ?? "") === query || order.id.toLowerCase() === query;
  const read = fields(order.endereco_entrega);
  return [order.id, String(order.order_number ?? ""), order.email_visitante ?? "", read("email"), read("destinatario")]
    .some(field => plain(field).includes(query));
}

// Allow-list only the fields needed on the parcel. Never copy telephone, CPF or e-mail.
export function shippingLabel(address: unknown) {
  const read = fields(address);
  const name = read("destinatario"), street = read("logradouro") || read("rua");
  const number = read("numero"), city = read("cidade"), state = read("estado").toUpperCase();
  const cep = read("cep");
  if (!name || !street || !number || !city || !/^[A-Z]{2}$/.test(state) || !/^\d{5}-?\d{3}$/.test(cep)) return "";
  return [
    name, [street, number, read("complemento")].filter(Boolean).join(", "),
    read("bairro"), city + " - " + state, "CEP " + maskCep(cep),
  ].filter(Boolean).join("\n");
}

// Stable order by id is required, including as a tie breaker when sorting by date.
// Advance by the rows actually returned, which may be below our requested page size.
export async function readReport<T extends { id: string }>(
  page: (start: number, end: number) => PromiseLike<{ data: T[] | null; count: number | null; error: unknown }>,
) {
  const rows: T[] = [];
  const seen = new Set<string>();
  let expected: number | undefined;
  do {
    const { data, count, error } = await page(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data || count == null || (expected != null && expected !== count) ||
      (!data.length && rows.length < count) || rows.length + data.length > count) {
      throw new Error("Consulta incompleta. Atualize os dados.");
    }
    expected = count;
    for (const row of data) {
      if (seen.has(row.id)) throw new Error("Os registros mudaram. Atualize os dados.");
      seen.add(row.id);
      rows.push(row);
    }
  } while (rows.length < expected);
  return rows;
}
