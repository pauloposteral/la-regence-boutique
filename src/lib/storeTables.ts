import type { Produto } from "@/hooks/useProdutos";
import { coffeeName } from "./catalog";
import { CLUB_PLANS, GRAMS_PER_CUP } from "./clubPlans";
import { effectivePrice, formatBRL } from "./money";
import { FREE_SHIPPING } from "./storeInfo";

/** A table in plain text: the page draws it and the HTML made at build time repeats it for who does not run JavaScript. */
export interface StoreTable {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
}

const reais = (value: number) => formatBRL(value).replace(",00", "");

export const SHIPPING_TABLE: StoreTable = {
  caption: "Quando o frete é grátis",
  head: ["Entrega em", "Compra avulsa", "Clube"],
  rows: [
    ["São Paulo", `A partir de ${reais(FREE_SHIPPING.saoPaulo)}`, "Sempre incluído"],
    ["Outros estados", `A partir de ${reais(FREE_SHIPPING.brazil)}`, "Sempre incluído"],
  ],
};

export const RETURNS_TABLE: StoreTable = {
  caption: "Prazos em uma olhada",
  head: ["O que houve", "Seu prazo", "O que fazer"],
  rows: [
    ["Desisti da compra", "7 dias corridos depois de receber", "Avise e devolva lacrado, na embalagem original"],
    ["Chegou avariado ou com defeito", "30 dias", "Mande o número do pedido e fotos"],
    ["Quero o dinheiro de volta", "Até 10 dias úteis depois que a devolução chega", "Volta na mesma forma de pagamento"],
  ],
};

export const GRIND_TABLE: StoreTable = {
  caption: "Moagem para cada preparo",
  head: ["Preparo", "Moagem", "Parece", "Tempo"],
  rows: [
    ["Espresso", "Fina", "Açúcar refinado", "25 a 30 segundos"],
    ["Cafeteira italiana", "Fina", "Sal de cozinha", "Até borbulhar"],
    ["Coador ou V60", "Média", "Açúcar cristal", "3 a 4 minutos"],
    ["Prensa francesa", "Grossa", "Sal grosso", "4 minutos"],
    ["Cold brew", "Grossa", "Sal grosso", "12 a 18 horas"],
  ],
};

export const CLUB_TABLE: StoreTable = {
  caption: "Comprar uma vez ou todo mês?",
  head: ["", "Uma vez", "Clube"],
  rows: [
    ["Frete", `Grátis desde ${reais(FREE_SHIPPING.saoPaulo)} em SP e ${reais(FREE_SHIPPING.brazil)} fora`, "Sempre incluído"],
    ["Quantidade", "A partir de 1 pacote", `${CLUB_PLANS.map((plan) => plan.packs).join(", ").replace(/, (\d+)$/, " ou $1")} pacotes de 250 g`],
    ["Pagamento", "Pix com 10% a menos, ou cartão", "Cartão, uma vez por mês"],
    ["Conta na loja", "Não precisa", "Precisa, para acompanhar e cancelar"],
    ["Fidelidade", "Não tem", "Não tem, e cancelar não tem multa"],
  ],
};

const ROASTS: Record<string, string> = { clara: "Clara", media: "Média", media_escura: "Média escura", escura: "Escura" };
/** Printed on the pack; the catalogue has no field for it. */
const BEANS: Record<string, string> = { "lr-caramelo-250g": "Microlote 100% arábica, origem única", "lr-mel-500g": "Arábica Catucaí Amarelo, de Campestre, MG" };

const gramsOf = (name: string): number | null => { const found = name.match(/(\d+)\s*g\b/i); return found ? Number(found[1]) : null; };
/** What the pack says about the bean, for a coffee whose origin is not in the catalogue. */
export const beanOf = (slug: string): string | null => BEANS[slug] ?? null;
/** @example cupsOf("LR Caramelo 250g") // 25 */
export const cupsOf = (name: string): number | null => { const grams = gramsOf(name); return grams ? Math.round(grams / GRAMS_PER_CUP) : null; };
type Comparable = Pick<Produto, "slug" | "nome" | "preco" | "preco_promocional" | "tipo_torra">;

/**
 * The coffees side by side, with what their cards do not say. A line only appears when every coffee has the answer, so there is never a hole in the table.
 * @example coffeesTable([caramelo, mel])?.rows[0] // ["Rende", "25 xícaras", "50 xícaras"]
 */
export function coffeesTable(coffees: readonly Comparable[]): StoreTable | null {
  if (coffees.length < 2) return null;
  const price = (coffee: Comparable) => effectivePrice(coffee.preco, coffee.preco_promocional);
  const cups = (coffee: Comparable) => cupsOf(coffee.nome);
  const lines: [string, (coffee: Comparable) => string | null][] = [
    ["Rende", (coffee) => { const total = cups(coffee); return total ? `${total} xícaras` : null; }],
    ["Por xícara", (coffee) => { const total = cups(coffee); return total ? formatBRL(price(coffee) / total) : null; }],
    ["Torra", (coffee) => (coffee.tipo_torra ? ROASTS[coffee.tipo_torra] ?? null : null)],
    ["Grão", (coffee) => beanOf(coffee.slug)],
  ];
  const rows = lines.map(([label, read]) => [label, ...coffees.map(read)]).filter((row): row is string[] => row.every((value) => value !== null));
  return { caption: "Os cafés lado a lado", head: ["", ...coffees.map((coffee) => coffeeName(coffee.nome))], rows };
}
