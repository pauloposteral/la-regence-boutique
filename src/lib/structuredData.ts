import { STORE, absoluteUrl } from "./storeInfo";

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
