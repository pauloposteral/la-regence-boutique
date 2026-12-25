/** Label of the Correios (or another carrier) bought at the Melhor Envio. The builders are pure; the client only sends. */
import { isValidCpf, isValidPhone, onlyDigits } from "./orderRecipient.ts";

const API = "https://melhorenvio.com.br/api/v2";
const USER_AGENT = "La Regence Cafes (contato@cafelaregence.com.br)";
const TIMEOUT_MS = 20_000;

export const SENDER = {
  name: "Cafe La Regence Ltda",
  email: "contato@cafelaregence.com.br",
  phone: "18996540883",
  company_document: "07717979000162",
  address: "Av. Guanabara",
  number: "2919",
  district: "Stella Maris",
  city: "Andradina",
  state_abbr: "SP",
  postal_code: "16901100",
} as const;

export interface Parcel { height: number; width: number; length: number; weight: number }
export interface LabelItem { name: string; quantity: number; unitValue: number; weightKg: number }
export interface Recipient {
  destinatario?: string | null; email?: string | null; telefone?: string | null; cpf?: string | null; cep?: string | null;
  logradouro?: string | null; numero?: string | null; complemento?: string | null; bairro?: string | null; cidade?: string | null; estado?: string | null;
}

/** Same box used by the quote the customer paid, so the label costs what the store expected. */
export const PACK_BOX = { width: 11, height: 6, length: 16 } as const;

/** What the carrier asks for and the order does not have, in words the team understands. */
export function missingForLabel(to: Recipient): string[] {
  const missing: string[] = [];
  if (!to.destinatario?.trim()) missing.push("nome");
  if (!isValidCpf(to.cpf ?? "")) missing.push("CPF");
  if (!isValidPhone(to.telefone ?? "")) missing.push("celular");
  if (onlyDigits(to.cep ?? "").length !== 8) missing.push("CEP");
  if (!to.logradouro?.trim()) missing.push("rua");
  if (!to.bairro?.trim()) missing.push("bairro");
  if (!to.cidade?.trim() || !/^[A-Z]{2}$/.test(to.estado ?? "")) missing.push("cidade");
  return missing;
}

/** Weight in kg of a row of the catalogue, which keeps grams (250) or, in old rows, kilos (0.25). */
export function weightKg(value: unknown, fallbackKg = 0.25): number {
  const weight = Number(value);
  if (!Number.isFinite(weight) || weight <= 0) return fallbackKg;
  return weight > 10 ? weight / 1000 : weight;
}

export function quotePayload(cep: string, items: readonly LabelItem[]) {
  return {
    from: { postal_code: SENDER.postal_code },
    to: { postal_code: onlyDigits(cep) },
    products: items.map((item, index) => ({
      id: String(index + 1), ...PACK_BOX, weight: Number(item.weightKg.toFixed(3)),
      insurance_value: Number((item.unitValue * item.quantity).toFixed(2)), quantity: item.quantity,
    })),
  };
}

interface CartInput {
  service: string;
  to: Recipient;
  items: readonly LabelItem[];
  parcel: Parcel;
  reference: string;
  /** 44 digits of the NF-e; without it the parcel travels with the declaration of contents. */
  invoiceKey?: string | null;
}

export function cartPayload({ service, to, items, parcel, reference, invoiceKey }: CartInput) {
  const invoice = onlyDigits(invoiceKey ?? "");
  const declared = items.reduce((sum, item) => sum + item.unitValue * item.quantity, 0);
  return {
    service: Number(service),
    from: { ...SENDER },
    to: {
      name: to.destinatario?.trim(), email: to.email || undefined, phone: onlyDigits(to.telefone ?? ""), document: onlyDigits(to.cpf ?? ""),
      address: to.logradouro?.trim(), number: to.numero?.trim() || "S/N", complement: to.complemento?.trim() || undefined,
      district: to.bairro?.trim(), city: to.cidade?.trim(), state_abbr: to.estado, postal_code: onlyDigits(to.cep ?? ""), country_id: "BR",
    },
    products: items.map((item) => ({ name: item.name, quantity: String(item.quantity), unitary_value: item.unitValue.toFixed(2) })),
    volumes: [parcel],
    options: {
      platform: "Loja La Regence", insurance_value: Number(declared.toFixed(2)), receipt: false, own_hand: false, reverse: false,
      ...(invoice.length === 44 ? { invoice: { key: invoice } } : { non_commercial: true }),
      tags: [{ tag: reference, url: null }],
    },
  };
}

/** Answer of the Melhor Envio that is not a success: `definite` says that nothing was done there. */
export class CarrierError extends Error {
  constructor(message: string, readonly status: number, readonly definite: boolean) { super(message); }
}

function readable(body: unknown, status: number): string {
  if (status === 401 || status === 403) return "O acesso ao Melhor Envio não permite comprar etiqueta. É preciso renovar a autorização.";
  if (body && typeof body === "object") {
    const { errors, message, error } = body as { errors?: Record<string, unknown>; message?: unknown; error?: unknown };
    const first = errors && Object.values(errors).flat().find((value) => typeof value === "string");
    const text = first ?? error ?? message;
    if (typeof text === "string" && text) return text.slice(0, 300);
  }
  return `O Melhor Envio respondeu com erro ${status}.`;
}

export function carrierClient(token: string, fetcher: typeof fetch = fetch) {
  return async function call<T>(method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(`${API}${path}`, {
        method,
        headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, "User-Agent": USER_AGENT },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      // The request may have arrived: whoever paid has to check before trying again.
      throw new CarrierError("O Melhor Envio não respondeu.", 0, false);
    }
    const text = await response.text();
    let parsed: unknown = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { /* some routes answer plain text */ }
    if (!response.ok) throw new CarrierError(readable(parsed, response.status), response.status, response.status < 500);
    return parsed as T;
  };
}
export type CarrierCall = ReturnType<typeof carrierClient>;

export const trackingUrl = (code: string) => `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(code)}`;
