import type { Database } from "@/integrations/supabase/types";

export type Grind = Database["public"]["Enums"]["tipo_moagem"];

export const GRIND_LABELS: Record<Grind, string> = {
  graos: "Em grãos",
  grossa: "Grossa",
  media: "Média",
  fina: "Fina",
  extra_fina: "Extra fina",
};

export interface BrewMethod {
  id: string;
  label: string;
  /** One word, for a row of pieces. */
  short: string;
  /** The label inside a sentence: "moído para …". */
  phrase: string;
  grind: Grind;
  tip: string;
}

/** How each way of making coffee asks for its grind. The order is the one shown to the customer. */
export const BREW_METHODS: readonly BrewMethod[] = [
  { id: "coador", label: "Coador ou V60", short: "Coador", phrase: "coador ou V60", grind: "media", tip: "Água quente, sem ferver, em fio e aos poucos." },
  { id: "italiana", label: "Cafeteira italiana", short: "Italiana", phrase: "cafeteira italiana", grind: "fina", tip: "Fogo baixo e tire assim que começar a borbulhar." },
  { id: "espresso", label: "Máquina de espresso", short: "Espresso", phrase: "máquina de espresso", grind: "fina", tip: "Se sair rápido demais, moa um pouco mais fino." },
  { id: "prensa", label: "Prensa francesa", short: "Prensa", phrase: "prensa francesa", grind: "grossa", tip: "Quatro minutos de infusão antes de baixar o êmbolo." },
  { id: "moedor", label: "Tenho moedor", short: "Moedor", phrase: "moer em casa", grind: "graos", tip: "Moa só a quantidade da vez, na hora de preparar." },
];

const GRINDS = Object.keys(GRIND_LABELS) as Grind[];

export function grindFromParam(value: string | null): Grind | null {
  return GRINDS.find((grind) => grind === value) ?? null;
}

export function weightLabel(grams: number): string {
  return grams >= 1000 ? `${(grams / 1000).toLocaleString("pt-BR")} kg` : `${grams} g`;
}
