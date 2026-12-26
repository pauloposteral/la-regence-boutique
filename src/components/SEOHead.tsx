import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { DEFAULT_PICTURE, fullTitle as withStoreName } from "@/lib/seoPages";
import { STORE, absoluteUrl } from "@/lib/storeInfo";

interface SEOHeadProps {
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  /** Canonical address; the current path, without the query, when omitted. */
  url?: string;
  type?: "website" | "article" | "product";
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
}

/** Lets Google show the large picture of the page instead of a thumbnail. */
const ROBOTS = "index, follow, max-image-preview:large";
const SITE_TITLE = `${STORE.name}, cafés especiais`;
const DEFAULT_DESC = `Cafés especiais torrados em ${STORE.city}, ${STORE.state}. Compre em grãos ou moído, ou receba todo mês pelo clube de assinatura.`;

const SEOHead = ({ title, description = DEFAULT_DESC, image = DEFAULT_PICTURE.image, imageAlt, url, type = "website", jsonLd, noIndex = false }: SEOHeadProps) => {
  const { pathname } = useLocation();
  const fullTitle = title ? withStoreName(title) : SITE_TITLE;
  const canonical = url ?? absoluteUrl(pathname === "/" ? "/" : pathname.replace(/\/+$/, ""));
  const picture = absoluteUrl(image);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noIndex ? "noindex, nofollow" : ROBOTS} />
      {!noIndex && <link rel="canonical" href={canonical} />}

      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:image" content={picture} />
      {imageAlt && <meta property="og:image:alt" content={imageAlt} />}
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content={STORE.name} />
      <meta property="og:locale" content="pt_BR" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={picture} />

      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
};

export default SEOHead;
