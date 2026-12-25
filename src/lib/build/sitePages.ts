import { GUIDES, type Guide } from "../../content/guides";
import { articleBlocks, type ArticleBlock } from "../article";
import { SEO_PAGES, type SeoPage } from "../seoPages";
import { CLUB_TABLE, GRIND_TABLE, RETURNS_TABLE, SHIPPING_TABLE, type StoreTable } from "../storeTables";
import { articleJsonLd } from "../structuredData";

/** An address as the build writes it: what the app needs plus the whole content, for who does not run JavaScript. */
export interface SitePage extends SeoPage {
  tables?: readonly StoreTable[];
  /** The whole article, after `text`. */
  blocks?: readonly ArticleBlock[];
}

const TABLES: Record<string, readonly StoreTable[]> = {
  "/frete": [SHIPPING_TABLE],
  "/trocas": [RETURNS_TABLE],
  "/assinatura": [CLUB_TABLE],
  "/blog/moagem-guia-completo": [GRIND_TABLE],
};

const guidePage = (guide: Guide): SitePage => ({
  path: `/blog/${guide.slug}`, type: "article", updated: guide.updated_at.slice(0, 10), ...guide.seo,
  heading: guide.titulo, text: [guide.resumo], blocks: articleBlocks(guide.conteudo),
  jsonLd: articleJsonLd(guide, guide.seo.image),
});

/**
 * Every public address of the site.
 * WHY apart from `SEO_PAGES`: that list travels in the first file of the store, and the text of the guides would make it heavier for everyone.
 */
export const SITE_PAGES: readonly SitePage[] = [...SEO_PAGES.map((page) => ({ ...page, tables: TABLES[page.path] })), ...GUIDES.map(guidePage)];
