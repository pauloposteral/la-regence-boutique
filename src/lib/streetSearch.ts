import { cepDigits, formatCep, plain, splitStreet } from "./address";

/** One stretch of a street: long streets have a CEP for each part and side. */
export interface StreetSegment {
  cep: string;
  bairro: string;
  /** As the Correios write it: "de 612 a 1510 - lado par". */
  range: string;
}

export interface FoundStreet {
  logradouro: string;
  cidade: string;
  estado: string;
  segments: StreetSegment[];
}

export interface NearbyPlace {
  cidade: string;
  estado: string;
  ruas: string[];
}

interface ViaCepRow { cep?: string; logradouro?: string; complemento?: string; bairro?: string; localidade?: string; uf?: string }
interface PhotonReply { features?: { properties?: { type?: string; name?: string; street?: string; city?: string; state?: string; countrycode?: string } }[] }

const MAX_STREETS = 6;
const MAX_NEARBY = 3;
/** Suffixes from 900 belong to one building or post office box, never to a street. */
const FIRST_BUILDING_SUFFIX = 900;
const KINDS: Record<string, string> = { r: "rua", av: "avenida", tv: "travessa", al: "alameda", pc: "praca", rod: "rodovia", estr: "estrada" };
const PREFIX = /^(rua|r\.|avenida|av\.?|travessa|tv\.?|alameda|al\.|praça|praca|pç\.?|rodovia|rod\.?|estrada|estr\.?|largo|viela)\s+/iu;
const STATES: Record<string, string> = {
  acre: "AC", alagoas: "AL", amapa: "AP", amazonas: "AM", bahia: "BA", ceara: "CE", "distrito federal": "DF", "espirito santo": "ES", goias: "GO",
  maranhao: "MA", "mato grosso": "MT", "mato grosso do sul": "MS", "minas gerais": "MG", para: "PA", paraiba: "PB", parana: "PR", pernambuco: "PE",
  piaui: "PI", "rio de janeiro": "RJ", "rio grande do norte": "RN", "rio grande do sul": "RS", rondonia: "RO", roraima: "RR", "santa catarina": "SC",
  "sao paulo": "SP", sergipe: "SE", tocantins: "TO",
};

/** Most people type "Paes Leme 1382", without the comma. */
export function typedStreet(value: string): { street: string; number: string } {
  const parts = splitStreet(value);
  if (parts.number) return { street: parts.street, number: parts.number };
  const match = /^(.*\p{L}{3}.*?)\s+(?:n[º°.]?\s*)?(\d{1,5}\s?[A-Za-z]?)$/u.exec(parts.street);
  return match ? { street: match[1], number: match[2].replace(/\s/g, "").toUpperCase() } : { street: parts.street, number: "" };
}

function streetName(value: string): { name: string; kind: string } {
  const line = splitStreet(value).street;
  const prefix = PREFIX.exec(line)?.[1] ?? "";
  const kind = plain(prefix).replace(".", "");
  return { name: line.slice(prefix.length).trim(), kind: KINDS[kind] ?? kind };
}

/** Whether a stretch such as "até 296/297" or "de 612 a 1510 - lado par" holds this house. */
export function segmentHas(range: string, number: string): boolean {
  const house = Number.parseInt(number, 10);
  const text = plain(range);
  if (!Number.isSafeInteger(house) || house < 1) return false;
  if (!text) return true;
  const even = house % 2 === 0;
  if ((text.includes("lado par") && !even) || (text.includes("lado impar") && even)) return false;
  const from = /\bde (\d+)(?:\/(\d+))?/.exec(text);
  const to = /(?:^ate|\ba) (\d+)(?:\/(\d+))?/.exec(text);
  if (!from && !to) return /^lado (par|impar)$/.test(text);
  return (!from || house >= Math.min(Number(from[1]), Number(from[2] ?? from[1]))) && (!to || house <= Math.max(Number(to[1]), Number(to[2] ?? to[1])));
}

/** The stretch of the street where the house is; null while the number does not tell. */
export const segmentFor = (street: FoundStreet, number: string): StreetSegment | null =>
  street.segments.length === 1 ? street.segments[0] : street.segments.find((segment) => segmentHas(segment.range, number)) ?? null;

/** Finds the CEP from what people do know: the street and the city. */
export async function searchStreet({ street, city, state }: { street: string; city: string; state: string }, signal?: AbortSignal): Promise<FoundStreet[]> {
  const typed = streetName(typedStreet(street).street);
  const town = city.trim();
  const uf = state.trim().toUpperCase();
  if (typed.name.length < 3 || town.length < 3 || !/^[A-Z]{2}$/.test(uf)) return [];

  const response = await fetch(`https://viacep.com.br/ws/${[uf, town, typed.name].map(encodeURIComponent).join("/")}/json/`, { signal });
  if (!response.ok) throw new Error(`Busca de rua: o serviço respondeu ${response.status}`);
  const rows = (await response.json()) as unknown;

  const wanted = plain(typed.name);
  const whole = plain(streetName(street).name);
  const found = new Map<string, FoundStreet & { score: number }>();
  for (const row of Array.isArray(rows) ? (rows as ViaCepRow[]) : []) {
    const digits = cepDigits(row.cep ?? "");
    if (digits.length !== 8 || !row.logradouro || !row.localidade || !row.uf || Number(digits.slice(5)) >= FIRST_BUILDING_SUFFIX) continue;
    const key = plain(`${row.logradouro}|${row.localidade}`);
    const entry = found.get(key) ?? { logradouro: row.logradouro, cidade: row.localidade, estado: row.uf, segments: [], score: closeness(row.logradouro, typed.kind, wanted, whole) };
    found.set(key, entry);
    const cep = formatCep(digits);
    if (!entry.segments.some((segment) => segment.cep === cep)) entry.segments.push({ cep, bairro: row.bairro ?? "", range: row.complemento ?? "" });
  }
  return [...found.values()].sort((a, b) => a.score - b.score).slice(0, MAX_STREETS).map(({ score: _score, ...entry }) => entry);
}

function closeness(official: string, kind: string, wanted: string, whole: string): number {
  const street = streetName(official);
  const title = plain(street.name);
  const name = title === whole ? 0 : title === wanted ? 1 : title.startsWith(wanted) ? 2 : 4;
  return name + (kind && street.kind !== kind ? 1 : 0);
}

/**
 * The streets around a position, from OpenStreetMap (Photon). Only called after the customer touches "usar minha
 * localização". WHY four decimals: about ten metres is enough to know the street.
 */
export async function nearbyStreets({ latitude, longitude }: { latitude: number; longitude: number }, signal?: AbortSignal): Promise<NearbyPlace> {
  const response = await fetch(`https://photon.komoot.io/reverse?lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}&limit=8&radius=1`, { signal });
  if (!response.ok) throw new Error(`Localização: o serviço respondeu ${response.status}`);
  const places = ((await response.json()) as PhotonReply).features?.map((feature) => feature.properties ?? {}) ?? [];
  const place = places.find((item) => item.countrycode === "BR" && item.city && STATES[plain(item.state ?? "")]);
  if (!place?.city) throw new Error("Localização sem cidade brasileira");
  const names = places.filter((item) => item.city === place.city).map((item) => (item.type === "street" ? item.name : item.street)).filter((name): name is string => Boolean(name));
  return { cidade: place.city, estado: STATES[plain(place.state ?? "")], ruas: [...new Set(names)].slice(0, MAX_NEARBY) };
}
