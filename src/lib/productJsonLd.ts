import type { Produto } from "@/hooks/useProdutos";
import { effectivePrice } from "./money";
import { packArt } from "./packArt";
import { STORE, absoluteUrl } from "./storeInfo";
import { RETURN_POLICY } from "./structuredData";

const OFFER_VALID_DAYS = 30;

/** schema.org Product. The rating is only declared when there are approved reviews. */
export function productJsonLd(product: Produto, rating: { media: number; total: number } | undefined, now = new Date()) {
  const validUntil = new Date(now.getTime() + OFFER_VALID_DAYS * 86_400_000).toISOString().slice(0, 10);
  const pictures = [...(packArt(product.slug)?.shared ?? []), ...(product.imagens ?? []).map((photo) => photo.url)];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nome,
    description: product.descricao || product.descricao_sensorial || product.nome,
    ...(pictures.length > 0 ? { image: pictures.map(absoluteUrl) } : {}),
    sku: product.id,
    brand: { "@type": "Brand", name: STORE.name },
    ...(product.categoria ? { category: product.categoria.nome } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/cafe/${product.slug}`),
      price: effectivePrice(product.preco, product.preco_promocional).toFixed(2),
      priceCurrency: "BRL",
      priceValidUntil: validUntil,
      itemCondition: "https://schema.org/NewCondition",
      availability: product.estoque > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", "@id": `${STORE.siteUrl}/#organization`, name: STORE.name },
      hasMerchantReturnPolicy: RETURN_POLICY,
    },
    ...(rating && rating.total > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Math.round(rating.media * 10) / 10, reviewCount: rating.total, bestRating: 5, worstRating: 1 } }
      : {}),
  };
}
