import { COFFEE_FACTS } from "./coffeeFacts.ts";
import { SITE, a, button, cards, curiosity, dataTable, h2, p, strong, type Card, type EmailPhoto, type EmailTable, type EmailTone } from "./emailParts.ts";

/** One issue of "Novidades da torrefação". A new month is a new entry here, with facts that hold and no price, which changes. */
export interface NewsEdition {
  slug: string;
  subject: string;
  preview: string;
  tone: EmailTone;
  photo: EmailPhoto;
  heading: string;
  opening: string;
  table: EmailTable;
  steps: readonly string[];
  facts: readonly (keyof typeof COFFEE_FACTS)[];
  guides: readonly Card[];
}

const guide = (slug: string, title: string, text: string, photo: EmailPhoto): Card => ({ title, text, photo, href: `${SITE}/blog/${slug}` });

export const NEWS_EDITIONS: readonly NewsEdition[] = [
  {
    slug: "2027-01",
    subject: "Café gelado, sem máquina e sem açúcar",
    preview: "A receita de cold brew para o calor de janeiro, e duas curiosidades para contar na mesa.",
    tone: "plum", photo: "cold-brew",
    heading: "Janeiro pede café gelado",
    opening: "Quando esquenta por aqui, o café da casa vai para a geladeira. Cold brew é café feito com água fria: você mistura à noite e de manhã está pronto, liso e adocicado.",
    table: { caption: "A receita", head: ["Para", "Café", "Água fria"], rows: [["Beber puro, com gelo", "70 g", "1 litro"], ["Misturar com leite ou tônica", "100 g", "1 litro"]] },
    steps: ["Misture o café, com moagem grossa, e a água fria em um pote de vidro.", "Tampe e deixe de 12 a 18 horas na geladeira.", "Passe em um filtro de papel e tome em até 5 dias."],
    facts: ["para", "fruta"],
    guides: [
      guide("cafeteira-italiana-como-usar", "Cafeteira italiana", "Como usar sem amargar.", "cafeteira-italiana"),
      guide("cafe-gourmet-ou-especial", "Gourmet ou especial?", "Quem dá a nota de cada café.", "xicara"),
    ],
  },
];

export const findEdition = (slug: unknown) => NEWS_EDITIONS.find((edition) => edition.slug === slug);

/** The opening of the shop with the purchase already on the screen. */
const buyLink = (coffee: string) => `${SITE}/?comprar=${coffee}&moagem=grossa`;

export function editionBody(edition: NewsEdition): string {
  const steps = edition.steps.map((step, index) => p(`${strong(`${index + 1}.`)} ${step}`)).join("");
  return p(edition.opening) + dataTable(edition.table) + steps
    + h2("Os cafés da casa, moídos para isso")
    + cards([
      { title: "LR Caramelo", text: "250 g, microlote 100% arábica.", href: buyLink("lr-caramelo-250g"), photo: "lr-caramelo-250g" },
      { title: "LR Mel", text: "500 g, notas de mel e baunilha.", href: buyLink("lr-mel-500g"), photo: "lr-mel-500g" },
    ])
    + edition.facts.map((name, index) => curiosity(COFFEE_FACTS[name], index === 0 ? undefined : "Mais uma para a mesa")).join("")
    + h2("Novos guias na loja") + cards(edition.guides)
    + p(`Quer receber café todo mês, sem lembrar de comprar? ${a(`${SITE}/assinatura`, "Conheça o Clube")}, com frete incluído.`)
    + button(`${SITE}/cafes`, "Ver os cafés")
    + p(`Respeita o grão.<br>${strong("Paulo, Café La Regence")}`);
}
