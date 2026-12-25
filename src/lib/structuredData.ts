import { FREE_SHIPPING, STORE, absoluteUrl } from "./storeInfo";

/** The right to give up a purchase made at a distance, as the returns page tells it. */
export const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "BR",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  refundType: "https://schema.org/FullRefund",
  merchantReturnLink: absoluteUrl("/trocas"),
} as const;

/** WHY only the rule of the whole country: Google does not read states of Brazil, so the lower limit of São Paulo cannot be told here. */
const SHIPPING_SERVICE = {
  "@type": "ShippingService",
  name: "Entrega em todo o Brasil",
  description: `Frete grátis a partir de R$ ${FREE_SHIPPING.saoPaulo} no estado de São Paulo e de R$ ${FREE_SHIPPING.brazil} nos outros estados.`,
  shippingConditions: {
    "@type": "ShippingConditions",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "BR" },
    orderValue: { "@type": "MonetaryAmount", minValue: FREE_SHIPPING.brazil, currency: "BRL" },
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "BRL" },
  },
} as const;

/** Store and site as schema.org data for the home page. */
export function storeJsonLd() {
  const organization = `${STORE.siteUrl}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "Store"],
        "@id": organization,
        name: STORE.name,
        alternateName: "Café La Regence",
        legalName: STORE.legalName,
        description: `Cafeteria aberta em ${STORE.foundedYear} em ${STORE.city}, ${STORE.state}, com torrefação própria de cafés especiais e clube de assinatura.`,
        url: STORE.siteUrl,
        logo: absoluteUrl("/images/logo-laregence.png"),
        image: absoluteUrl("/og/inicio-v1.jpg"),
        telephone: STORE.phoneE164,
        email: STORE.email,
        foundingDate: String(STORE.foundedYear),
        address: {
          "@type": "PostalAddress",
          streetAddress: STORE.addressLine,
          addressLocality: STORE.city,
          addressRegion: STORE.state,
          postalCode: STORE.postalCode,
          addressCountry: "BR",
        },
        sameAs: [STORE.instagramUrl],
        hasMerchantReturnPolicy: RETURN_POLICY,
        hasShippingService: SHIPPING_SERVICE,
      },
      {
        "@type": "WebSite",
        "@id": `${STORE.siteUrl}/#website`,
        url: STORE.siteUrl,
        name: STORE.name,
        inLanguage: "pt-BR",
        publisher: { "@id": organization },
      },
    ],
  };
}

/** The shelf as a list, so a search result can show the coffees one by one. */
export function coffeeListJsonLd(coffees: readonly { slug: string; name: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Cafés da La Regence",
    itemListElement: coffees.map((coffee, index) => ({ "@type": "ListItem", position: index + 1, name: coffee.name, url: absoluteUrl(`/cafe/${coffee.slug}`) })),
  };
}

/** schema.org Article for a coffee guide. */
export function articleJsonLd(article: { slug: string; titulo: string; resumo: string | null; created_at: string; updated_at: string }, photo?: string) {
  const publisher = { "@type": "Organization", "@id": `${STORE.siteUrl}/#organization`, name: STORE.name, url: STORE.siteUrl };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.titulo,
    ...(article.resumo ? { description: article.resumo } : {}),
    ...(photo ? { image: absoluteUrl(photo) } : {}),
    datePublished: article.created_at,
    dateModified: article.updated_at,
    inLanguage: "pt-BR",
    author: publisher,
    publisher,
    mainEntityOfPage: absoluteUrl(`/blog/${article.slug}`),
  };
}
