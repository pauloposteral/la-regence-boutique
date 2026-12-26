/** Facts about the store in one place, so header, footer, SEO and the guide never disagree. */
export const STORE = {
  name: "La Regence",
  legalName: "Cafe La Regence Ltda",
  cnpj: "07.717.979/0001-62",
  siteUrl: "https://cafelaregence.com.br",
  foundedYear: 2006,
  email: "contato@cafelaregence.com.br",
  phoneDisplay: "(18) 99654-0883",
  phoneE164: "+5518996540883",
  whatsappNumber: "5518996540883",
  instagramHandle: "@cafelaregence",
  instagramUrl: "https://www.instagram.com/cafelaregence",
  addressLine: "Av. Guanabara, 2919, Stella Maris",
  city: "Andradina",
  state: "SP",
  postalCode: "16901-100",
} as const;

/** The store on the map of the phone. */
export const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Café La Regence, ${STORE.addressLine}, ${STORE.city} - ${STORE.state}`)}`;

/** Same values as the active rows of `regras_frete_gratis`, which is what the checkout really applies. */
export const FREE_SHIPPING = { brazil: 150, saoPaulo: 100 } as const;

export function whatsappUrl(message: string): string {
  return `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** Absolute address of a path or file of this site; absolute URLs pass through. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${STORE.siteUrl}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
