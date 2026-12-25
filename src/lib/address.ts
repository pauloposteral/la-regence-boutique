/** Reads the ways people write a Brazilian address: one line from the phone, a pasted message, a street with the number. */
export interface StreetLine {
  street: string;
  number: string;
  complement: string;
}

const COMPLEMENT_WORD = /^(?:ap(?:to|artamento)?\.?|bloco|bl\.?|casa|sala|sl\.?|conj(?:unto)?\.?|cj\.?|fundos|andar|torre|loja|quadra|qd\.?|lote|lt\.?)(?=[\s\d]|$)/iu;
const STREET_COMMA_NUMBER = /^([^\n,]*\p{L}[^\n,]*?)\s*,\s*(?:n(?:[º°.]|úmero|umero|o\.?)?\s*)?(\d{1,6}\s?[A-Za-z]?(?![\p{L}\d])|s\s?\/\s?n)(.*)$/isu;
const LONGEST_PASTE = 600;

export const cepDigits = (value: string): string => value.replace(/\D/g, "").slice(0, 8);
export const formatCep = (digits: string): string => `${digits.slice(0, 5)}-${digits.slice(5)}`;

/** Lower case and without accents, to compare what was typed with what the service knows. */
export const plain = (value: string): string => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

const complementOf = (rest: string): string =>
  rest.split(/\s[-–]\s|[,;\n]/).map((part) => part.replace(/^[\s-]+|[\s-]+$/g, "")).filter((part) => COMPLEMENT_WORD.test(part)).join(", ").slice(0, 100);

/** "Avenida Paulista, 1000 apto 12" is one line in address books and messages. */
export function splitStreet(value: string): StreetLine {
  const line = value.trim().replace(/[ \t]+/g, " ");
  const match = STREET_COMMA_NUMBER.exec(line);
  if (!match) return { street: line, number: "", complement: "" };
  const number = /^s/i.test(match[2]) ? "S/N" : match[2].replace(/\s/g, "").toUpperCase();
  return { street: match[1].trim(), number, complement: complementOf(match[3]) };
}

/** Only a text that carries a CEP is read as a full address. */
export function parseAddress(value: string): { cep: string; number: string; complement: string } | null {
  const raw = value.slice(0, LONGEST_PASTE);
  const found = /(^|[^\d-])(\d{5})[-\s]?(\d{3})(?![\d-])/.exec(raw);
  if (!found) return null;
  const rest = (raw.slice(0, found.index) + found[1] + raw.slice(found.index + found[0].length)).replace(/\bcep\b\s*:?/gi, "").trim();
  const { number, complement } = splitStreet(rest);
  return { cep: formatCep(found[2] + found[3]), number, complement };
}

/** The number inside "R. das Flores 45", once the official name of the street is known. */
export function houseNumber(line: string, officialStreet: string): string {
  const parts = splitStreet(line);
  if (parts.number) return parts.number;
  const match = /^(.*?\S)\s+(?:n[º°.]?\s*)?(\d{1,5}\s?[A-Za-z]?)$/u.exec(parts.street);
  const lastWord = (text: string) => plain(text).split(" ").at(-1);
  return match && officialStreet && lastWord(match[1]) === lastWord(officialStreet) ? match[2].replace(/\s/g, "").toUpperCase() : "";
}
