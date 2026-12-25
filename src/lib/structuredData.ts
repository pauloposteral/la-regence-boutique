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
        image: absoluteUrl("/og-image.jpg"),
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
