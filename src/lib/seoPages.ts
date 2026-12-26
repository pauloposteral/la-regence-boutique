import { CLUB_FROM_PRICE } from "./clubPlans";
import { CLUB_QUESTIONS, FAQ_SECTIONS, faqJsonLd } from "./faq";
import { formatBRL } from "./money";
import { FREE_SHIPPING, STORE, absoluteUrl } from "./storeInfo";
import { coffeeListJsonLd, storeJsonLd } from "./structuredData";

/** What a search engine, a shared link and a reader without JavaScript get from each address. */
export interface SeoPage {
  path: string;
  /** Without the store name, which `fullTitle` adds. */
  title: string;
  description: string;
  /** JPEG of 1200×630 in `public/og`. WHY: WhatsApp skips WebP previews. */
  image: string;
  imageAlt: string;
  type: "website" | "article" | "product";
  heading: string;
  text: readonly string[];
  /** Day of the last real change to the content, for the sitemap. */
  updated: string;
  jsonLd?: Record<string, unknown>;
  /** Kept out of the sitemap, still with its own title. */
  unlisted?: boolean;
}

type Picture = Pick<SeoPage, "image" | "imageAlt">;

const HOME_PICTURE: Picture = { image: "/og/inicio-v2.jpg", imageAlt: "Pacotes de LR Caramelo 250 g e LR Mel 500 g ao lado do nome Café especial de Andradina" };
const CARAMELO_PICTURE: Picture = { image: "/og/lr-caramelo-250g-v2.jpg", imageAlt: "Pacote de LR Caramelo 250 g com caramelos e grãos torrados sobre fundo verde" };
const MEL_PICTURE: Picture = { image: "/og/lr-mel-500g-v2.jpg", imageAlt: "Pacote de LR Mel 500 g ao lado de um pote de mel sobre fundo laranja" };
const CLUB_PICTURE: Picture = { image: "/og/clube-v2.jpg", imageAlt: "Caixa do Clube La Regence aberta, com dois pacotes de café, sobre fundo cereja" };
const HOUSE_PICTURE: Picture = { image: "/og/casa-v2.jpg", imageAlt: "Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" };

export const DEFAULT_PICTURE = HOME_PICTURE;

const FREE_SHIPPING_TEXT = `O frete é grátis a partir de ${formatBRL(FREE_SHIPPING.saoPaulo)} para o estado de São Paulo e de ${formatBRL(FREE_SHIPPING.brazil)} para o resto do Brasil.`;

export const SEO_PAGES: readonly SeoPage[] = [
  {
    path: "/", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Café especial em grãos, moído ou por assinatura",
    description: "Cafés especiais da La Regence, torrados em Andradina, SP. Compre em grãos ou moído, ou receba todo mês pelo clube com frete incluído.",
    heading: "Café especial da La Regence",
    text: [
      `A La Regence é uma cafeteria aberta em ${STORE.foundedYear} em ${STORE.city}, SP, com torrefação própria. Você compra os cafés uma vez ou recebe todo mês.`,
      "O LR Caramelo vem em 250 g e o LR Mel em 500 g, em grãos ou moídos para coador, espresso, italiana ou prensa.",
      `O clube começa em ${formatBRL(CLUB_FROM_PRICE)} por mês, com frete incluído e sem fidelidade. ${FREE_SHIPPING_TEXT}`,
    ],
    jsonLd: storeJsonLd(),
  },
  {
    path: "/cafes", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Café especial em grãos e moído para comprar",
    description: "Compre café em grãos ou moído para coador, espresso, italiana e prensa, direto da torrefação La Regence, em Andradina, SP. Entrega em todo o Brasil.",
    heading: "Nossos cafés",
    text: ["LR Caramelo 250 g: microlote 100% arábica, de origem única e torra média.", "LR Mel 500 g: arábica do sul de Minas, com notas de mel, baunilha e caramelo.", FREE_SHIPPING_TEXT],
    jsonLd: coffeeListJsonLd([{ slug: "lr-caramelo-250g", name: "LR Caramelo 250 g" }, { slug: "lr-mel-500g", name: "LR Mel 500 g" }]),
  },
  {
    path: "/assinatura", type: "website", updated: "2026-12-25", ...CLUB_PICTURE,
    title: "Assinatura de café com frete incluído",
    description: `Clube de assinatura de café: receba todo mês, em grãos ou moído do seu jeito. Planos a partir de ${formatBRL(CLUB_FROM_PRICE)}, sem fidelidade.`,
    heading: "Café bom todo mês",
    text: CLUB_QUESTIONS.map(({ q, a }) => `${q} ${a}`),
    jsonLd: faqJsonLd(CLUB_QUESTIONS),
  },
  {
    path: "/cafe/lr-caramelo-250g", type: "product", updated: "2026-12-25", ...CARAMELO_PICTURE,
    title: "LR Caramelo 250 g, café especial",
    description: "Microlote 100% arábica, de origem única e torra média. Pacote de 250 g em grãos ou moído para o seu preparo, com entrega em todo o Brasil.",
    heading: "LR Caramelo 250 g",
    text: ["Microlote 100% arábica, de origem única e torra média, da torrefação La Regence.", "Escolha em grãos ou moído para coador, espresso, italiana ou prensa. Também dá para receber todo mês pelo clube."],
  },
  {
    path: "/cafe/lr-mel-500g", type: "product", updated: "2026-12-25", ...MEL_PICTURE,
    title: "LR Mel 500 g, café especial do sul de Minas",
    description: "Arábica Catucaí Amarelo com notas de mel, baunilha e caramelo, corpo leve e final doce. Pacote de 500 g em grãos ou moído para o seu preparo.",
    heading: "LR Mel 500 g",
    text: ["Café arábica Catucaí Amarelo, cultivado na região vulcânica do sul de Minas, com notas de mel, baunilha e caramelo, corpo leve e final doce.", "Escolha em grãos ou moído para coador, espresso, italiana ou prensa."],
  },
  {
    path: "/sobre", type: "website", updated: "2026-12-25", ...HOUSE_PICTURE,
    title: "Cafeteria e torrefação de café em Andradina",
    description: "A história da La Regence: cafeteria aberta em 2006 em Andradina, SP, que passou a torrar os próprios cafés e abriu uma escola de baristas em 2022.",
    heading: "Uma cafeteria que aprendeu a torrar",
    text: ["O Café La Regence abriu as portas em 2006, em Andradina, no interior de São Paulo. Em 2022 a casa passou a torrar o próprio café e abriu a Escola de Baristas La Regence.", "Hoje a gente escolhe o grão, torra, serve no balcão e manda para a sua casa."],
  },
  {
    path: "/blog", type: "website", updated: "2026-12-25", ...HOUSE_PICTURE,
    title: "Guias de café: preparo, moagem e torra",
    description: "Cafeteira italiana, prensa francesa, cold brew, moagem e torra: guias curtos, com tabelas e medidas, de quem torra café na La Regence.",
    heading: "Guias de café",
    text: ["Preparo, moagem e origem, explicados por quem torra."],
  },
  {
    path: "/blog/metodos-de-preparo", type: "article", updated: "2026-09-08", ...MEL_PICTURE,
    title: "Métodos de preparo de café: qual escolher",
    description: "Coado, prensa francesa, aeropress ou espresso: o que cada método de preparo de café muda na xícara e por onde começar em casa.",
    heading: "Métodos de preparo: qual combina com o seu café",
    text: ["O filtro de papel retém óleos e entrega clareza. Metal e imersão entregam corpo.", "Coado: xícara limpa. Prensa francesa: corpo denso, 4 minutos de infusão e moagem grossa. Aeropress: rápida e versátil. Espresso: concentra doçura e corpo.", "Para começar em casa, um coador e uma balança já fazem a maior diferença."],
  },
  {
    path: "/blog/moagem-guia-completo", type: "article", updated: "2026-09-08", ...CARAMELO_PICTURE,
    title: "Moagem do café: guia por método de preparo",
    description: "Qual moagem usar no espresso, no coador, na aeropress e na prensa francesa, e como corrigir um café amargo ou aguado só pela moagem.",
    heading: "Moagem: o ajuste que salva (ou arruína) a sua xícara",
    text: ["Espresso: extra fina. Aeropress: fina a média. Coador: média, com textura de açúcar cristal. Prensa francesa: grossa, com textura de sal grosso.", "Café amargo e seco pede moagem mais grossa. Café ácido e aguado pede moagem mais fina."],
  },
  {
    path: "/blog/origem-terroir-cafe", type: "article", updated: "2026-09-08", ...HOUSE_PICTURE,
    title: "Terroir do café: como a origem muda o sabor",
    description: "Altitude, solo, clima e processo desenham o sabor do café antes da torra. Aprenda a ler a origem de um café especial na hora de comprar.",
    heading: "Origem: por que o terroir muda tudo no seu café",
    text: ["Altitude, solo, chuva e sombra definem a densidade do grão e a concentração de açúcares.", "Quem gosta de xícara doce e encorpada procura cafés naturais de altitude. Quem prefere acidez mais viva vai de lavados."],
  },
  {
    path: "/faq", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Dúvidas sobre compra, frete e clube de café",
    description: "Pagamento, frete, moagem, trocas e clube de assinatura: as respostas da La Regence sobre a compra de café especial pela internet.",
    heading: "Dúvidas",
    text: FAQ_SECTIONS.flatMap((section) => section.items).map(({ q, a }) => `${q} ${a}`),
    jsonLd: faqJsonLd(FAQ_SECTIONS.flatMap((section) => section.items)),
  },
  {
    path: "/contato", type: "website", updated: "2026-12-25", ...HOUSE_PICTURE,
    title: "Contato, WhatsApp e endereço em Andradina",
    description: "Fale com a La Regence por WhatsApp, e-mail ou formulário, de segunda a sábado, das 8h às 18h. Endereço da cafeteria em Andradina, SP.",
    heading: "Fale com a gente",
    text: [`${STORE.addressLine}, ${STORE.city}, ${STORE.state}. WhatsApp ${STORE.phoneDisplay}. E-mail ${STORE.email}.`],
  },
  {
    path: "/frete", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Frete e entrega de café em todo o Brasil",
    description: `Frete grátis a partir de R$ ${FREE_SHIPPING.saoPaulo} em São Paulo e de R$ ${FREE_SHIPPING.brazil} no resto do Brasil. Veja prazos, rastreio e a entrega do Clube La Regence.`,
    heading: "Frete e entrega",
    text: [FREE_SHIPPING_TEXT, "O prazo aparece na página de cada café e no fechamento do pedido, assim que você informa o CEP. No clube, o frete está sempre incluído."],
  },
  {
    path: "/trocas", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Trocas, devoluções e reembolso",
    description: "Como desistir da compra em até 7 dias, avisar que o café chegou avariado e receber o reembolso da loja La Regence.",
    heading: "Trocas e devoluções",
    text: ["Você pode desistir da compra em até 7 dias corridos depois de receber, com o produto lacrado e na embalagem original.", "O reembolso sai na mesma forma de pagamento em até 10 dias úteis depois que o produto devolvido chega."],
  },
  {
    path: "/politica-privacidade", type: "website", updated: "2026-12-25", ...HOME_PICTURE,
    title: "Política de privacidade",
    description: "Quais dados pessoais a loja La Regence coleta, para que usa, com quem compartilha e como pedir acesso, correção ou exclusão pela LGPD.",
    heading: "Privacidade",
    text: [`Para acessar, corrigir ou excluir seus dados, escreva para ${STORE.email}.`],
  },
  {
    path: "/termos", type: "website", updated: "2026-03-01", ...HOME_PICTURE,
    title: "Termos de uso da loja",
    description: "Regras de uso da loja online La Regence: produtos, preços, formas de pagamento, conta do cliente e direitos sobre o conteúdo.",
    heading: "Termos de uso",
    text: ["Ao utilizar o site cafelaregence.com.br, você concorda com estes termos de uso."],
  },
  {
    path: "/rastreio", type: "website", updated: "2026-12-25", unlisted: true, ...HOME_PICTURE,
    title: "Rastrear pedido",
    description: "Acompanhe o seu pedido na La Regence com o código que chegou no e-mail e o e-mail usado na compra. Não precisa ter conta.",
    heading: "Onde está o meu café?",
    text: ["Use o código que chegou no seu e-mail. Não precisa ter conta."],
  },
];

export const fullTitle = (title: string): string => `${title} | ${STORE.name}`;

export function seoPage(path: string): SeoPage | undefined {
  return SEO_PAGES.find((page) => page.path === path);
}

/** Props of `SEOHead` for an address of the list. Fails loudly: a page asking for a missing entry is a mistake in the code. */
export function seoFor(path: string): Pick<SeoPage, "title" | "description" | "image" | "imageAlt" | "type" | "jsonLd"> {
  const page = seoPage(path);
  if (!page) throw new Error(`No SEO entry for ${path}`);
  const { title, description, image, imageAlt, type, jsonLd } = page;
  return { title, description, image, imageAlt, type, jsonLd };
}

export interface Crumb {
  name: string;
  url: string;
}

export function breadcrumbJsonLd(items: readonly Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

/** Way back to the home page, for the addresses that live under another one. */
export function crumbsFor(page: SeoPage): Crumb[] {
  const parent = page.path.startsWith("/cafe/") ? { name: "Cafés", path: "/cafes" } : page.path.startsWith("/blog/") ? { name: "Guias de café", path: "/blog" } : null;
  if (!parent) return [];
  return [
    { name: "Início", url: absoluteUrl("/") },
    { name: parent.name, url: absoluteUrl(parent.path) },
    { name: page.heading, url: absoluteUrl(page.path) },
  ];
}
