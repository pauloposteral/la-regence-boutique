/**
 * What the owner changes in the store from WhatsApp, through the Tião. A closed list of fields: anything outside it is
 * refused with the reason. Every change keeps what was there before, so it can be undone.
 */
import { DEFAULT_INPUTS, packCost, saleResult, shippingFor, type PricingInputs } from "./pricing.ts";

export type Row = Record<string, unknown> & { id: string };
export type Patch = Record<string, unknown>;
export type Target = "produto" | "cupom" | "aviso";
export const TABLE_OF: Readonly<Record<Target, "produtos" | "cupons" | "banners">> = { produto: "produtos", cupom: "cupons", aviso: "banners" };

/** The owner is told exactly this; nothing was written. */
export class Refusal extends Error {
  constructor(message: string, readonly kind: "campo" | "nao_achei" | "qual" | "confirmar" | "mudou" = "campo") { super(message); }
}

const money = (value: unknown) => `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const plain = (text: unknown) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();

const isNumber = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const cents = (value: number) => Math.round(value * 100) / 100;
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null);

interface Field { column: string; label: string; read: (value: unknown) => unknown; show: (value: unknown) => string }
/** `undefined` from `read` is a value that is not accepted; `null` is a real "none". */
const number = (min: number, max: number, whole = false) => (value: unknown) => (isNumber(value, min, max) && (!whole || Number.isInteger(value)) ? cents(value) : undefined);
const orNone = (read: (value: unknown) => unknown) => (value: unknown) => (value === null ? null : read(value));
const flag = (value: unknown) => (typeof value === "boolean" ? value : undefined);
const words = (max: number) => (value: unknown) => text(value, max) ?? undefined;
const none = (show: (value: unknown) => string, empty = "nenhum") => (value: unknown) => (value === null || value === undefined || value === "" ? empty : show(value));
const yes = (on: string, off: string) => (value: unknown) => (value ? on : off);
const short = (value: unknown) => { const all = String(value); return all.length > 90 ? `“${all.slice(0, 87)}…”` : `“${all}”`; };

const FIELDS: Readonly<Record<Target, Readonly<Record<string, Field>>>> = {
  produto: {
    preco: { column: "preco", label: "preço", read: number(1, 5000), show: money },
    preco_promocional: { column: "preco_promocional", label: "preço de oferta", read: orNone(number(1, 5000)), show: none(money, "sem oferta") },
    a_venda: { column: "ativo", label: "à venda", read: flag, show: yes("sim", "não") },
    destaque: { column: "destaque", label: "destaque", read: flag, show: yes("sim", "não") },
    estoque: { column: "estoque", label: "estoque", read: number(0, 99_999, true), show: String },
    descricao: { column: "descricao", label: "descrição", read: words(1500), show: none(short, "sem descrição") },
    notas: {
      column: "notas_sensoriais", label: "notas", show: none((value) => (value as string[]).join(", ") || "nenhuma", "nenhuma"),
      read: (value) => (Array.isArray(value) && value.length <= 6 && value.every((note) => text(note, 40)) ? value.map((note) => String(note).trim()) : undefined),
    },
    pontos_sca: { column: "sca_score", label: "pontuação", read: orNone(number(60, 100)), show: none((value) => String(value).replace(".", ","), "sem pontuação") },
  },
  cupom: {
    percentual: { column: "desconto_percentual", label: "desconto", read: number(1, 50), show: none((value) => `${String(value).replace(".", ",")}%`) },
    minimo: { column: "valor_minimo", label: "compra mínima", read: orNone(number(0, 5000)), show: none(money, "sem mínimo") },
    usos: { column: "usos_restantes", label: "usos", read: orNone(number(0, 100_000, true)), show: none(String, "sem limite") },
    valido_ate: {
      column: "valido_ate", label: "vale até", show: none((value) => new Date(String(value)).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }), "sem prazo"),
      // The whole last day, in the time of the store.
      read: orNone((value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? `${value}T23:59:59-03:00` : undefined)),
    },
    ligado: { column: "ativo", label: "ligado", read: flag, show: yes("sim", "não") },
  },
  aviso: {
    titulo: { column: "titulo", label: "título", read: words(60), show: short },
    texto: { column: "subtitulo", label: "texto", read: orNone(words(120)), show: none(short, "sem texto") },
    link: { column: "link", label: "página", read: (value) => (typeof value === "string" && /^\/[\w\-/?=&#%.]{0,200}$/.test(value) && !value.startsWith("//") ? value : undefined), show: none(String, "sem página") },
    ligado: { column: "ativo", label: "ligado", read: flag, show: yes("sim", "não") },
  },
};

/** What each target accepts, for the message of a refusal. */
export const fieldsOf = (target: Target) => Object.keys(FIELDS[target]).join(", ");

/** The columns to write. Unknown field or bad value stops everything: half an order is worse than none. */
export function readPatch(target: Target, fields: Record<string, unknown>): Patch {
  const patch: Patch = {};
  for (const [name, value] of Object.entries(fields)) {
    const field = Object.prototype.hasOwnProperty.call(FIELDS[target], name) ? FIELDS[target][name] : null;
    if (!field) throw new Refusal(`Aqui não dá para mudar “${name}”. Dá para mudar: ${fieldsOf(target)}.`);
    const read = field.read(value);
    if (read === undefined) throw new Refusal(`O valor de ${field.label} não serve: ${JSON.stringify(value)}.`);
    patch[field.column] = read;
  }
  if (Object.keys(patch).length === 0) throw new Refusal(`Diga o que mudar: ${fieldsOf(target)}.`);
  return patch;
}

const NAME_OF: Readonly<Record<Target, string>> = { produto: "nome", cupom: "codigo", aviso: "titulo" };
export const nameOf = (target: Target, row: Row) => String(row[NAME_OF[target]] ?? "");

/** The row the owner named: exact name first, then every word he said. Two that match is a question, never a guess. */
export function findRow(target: Target, rows: readonly Row[], said: string): Row {
  const wanted = plain(said);
  if (!wanted) throw new Refusal("Diga qual.", "qual");
  const exact = rows.filter((row) => plain(nameOf(target, row)) === wanted || row.id === said || row.slug === said);
  const found = exact.length > 0 ? exact : rows.filter((row) => wanted.split(" ").every((word) => plain(nameOf(target, row)).split(" ").includes(word)));
  if (found.length === 1) return found[0];
  const names = (list: readonly Row[]) => list.slice(0, 8).map((row) => nameOf(target, row)).join("; ");
  if (found.length > 1) throw new Refusal(`Qual deles? ${names(found)}.`, "qual");
  throw new Refusal(`Não achei “${said}”. Existem: ${names(rows) || "nenhum"}.`, "nao_achei");
}

const same = (a: unknown, b: unknown) => {
  if (typeof b === "number" && a !== null && a !== undefined) return Number(a) === b;
  if (typeof a === "string" && typeof b === "string" && /^\d{4}-\d\d-\d\dT/.test(b)) return Date.parse(a) === Date.parse(b);
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
};

export interface Change { before: Patch; after: Patch; lines: string[] }

/** Only what really changes, with the before and the after in words. */
export function diff(target: Target, row: Row, patch: Patch): Change {
  const before: Patch = {}, after: Patch = {}, lines: string[] = [];
  for (const field of Object.values(FIELDS[target])) {
    if (!(field.column in patch) || same(row[field.column], patch[field.column])) continue;
    before[field.column] = row[field.column] ?? null;
    after[field.column] = patch[field.column];
    lines.push(`${field.label}: de ${field.show(row[field.column])} para ${field.show(patch[field.column])}`);
  }
  return { before, after, lines };
}

const BIG_STEP = 0.5;

/** Reasons to ask him once more. WHY only these: he ordered on 14/11 that the Tião does what he asks, without a question before. */
export function doubts(row: Row, after: Patch, inputs: PricingInputs = DEFAULT_INPUTS): string[] {
  const found: string[] = [];
  if (!("preco" in after) && !("preco_promocional" in after)) return found;
  const price = Number(after.preco ?? row.preco);
  const offer = "preco_promocional" in after ? after.preco_promocional : row.preco_promocional;
  if (offer !== null && offer !== undefined && Number(offer) >= price) throw new Refusal(`A oferta (${money(offer)}) precisa ser menor que o preço (${money(price)}). Para acabar com a oferta, mande sem oferta.`);
  const now = Number(row.preco_promocional ?? row.preco), next = Number(offer ?? price);
  if (now > 0 && Math.abs(next - now) / now > BIG_STEP) found.push(`o preço muda mais de 50% (de ${money(now)} para ${money(next)})`);
  const grams = Number(row.peso_padrao);
  if (grams > 0) {
    const { left } = saleResult({ price: next, goods: packCost(grams, inputs), payment: "pix", shipping: shippingFor(grams, "far"), shippingOnTop: true }, inputs);
    if (left <= 0) found.push(`no Pix, a loja perde ${money(-left)} por pacote`);
  }
  return found;
}

/** Variants repeat the price of the coffee; the ones with a price of their own stay as they are. */
export const variantsToFollow = (variants: readonly { id: string; preco: unknown }[], oldPrice: unknown) =>
  variants.filter((variant) => Number(variant.preco) === Number(oldPrice)).map((variant) => variant.id);

/** An undo is only safe while nobody changed the same fields after. */
export function undoPatch(target: Target, row: Row, record: { before: Patch; after: Patch }): Patch {
  const moved = Object.keys(record.after).filter((column) => !same(row[column], record.after[column]));
  if (moved.length > 0) throw new Refusal(`Depois dessa mudança, ${nameOf(target, row)} mudou de novo. Não desfiz nada; diga o valor que você quer.`, "mudou");
  return record.before;
}

export interface NewCoupon { codigo: string; percentual: number; minimo?: number | null; usos?: number | null; valido_ate?: string | null }
export function couponRow({ codigo, ...fields }: NewCoupon): Patch {
  const code = String(codigo ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new Refusal("O código do cupom tem de 3 a 20 letras ou números, sem espaço nem acento.");
  if (fields.percentual === undefined) throw new Refusal("Diga o desconto do cupom, em %.");
  return { valor_minimo: null, usos_restantes: null, valido_ate: null, ...readPatch("cupom", { ...fields, ligado: true }), codigo: code, tipo: "desconto" };
}

export function noticeRow(fields: Record<string, unknown>): Patch {
  const patch = readPatch("aviso", { ligado: true, ...fields });
  if (!patch.titulo || !patch.link) throw new Refusal("O aviso precisa de um título e da página que ele abre, por exemplo /cafes.");
  return { subtitulo: null, ordem: 0, ...patch };
}
