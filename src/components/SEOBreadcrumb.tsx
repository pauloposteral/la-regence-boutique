import { Helmet } from "react-helmet-async";
import { breadcrumbJsonLd, type Crumb } from "@/lib/seoPages";

/** BreadcrumbList for search engines. */
const SEOBreadcrumb = ({ items }: { items: Crumb[] }) => {
  if (!items.length) return null;
  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd(items))}</script>
    </Helmet>
  );
};

export default SEOBreadcrumb;
