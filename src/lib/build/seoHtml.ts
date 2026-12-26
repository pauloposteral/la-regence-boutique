import { textRuns, type ArticleBlock } from "../article";
import { breadcrumbJsonLd, crumbsFor, fullTitle, type SeoPage } from "../seoPages";
import { STORE, absoluteUrl } from "../storeInfo";
import type { StoreTable } from "../storeTables";
import { SITE_PAGES, type SitePage } from "./sitePages";

const HEAD_BLOCK = /<!-- seo:head -->[\s\S]*?<!-- \/seo:head -->/;
const BODY_BLOCK = /<!-- seo:body -->[\s\S]*?<!-- \/seo:body -->/;

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** WHY: "</script>" inside a string would end the tag early. */
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * Head tags of one address. Every tag carries `data-rh`, the mark of react-helmet-async, so the app replaces them
 * instead of adding a second set.
 *
 * WHY the home page has no canonical here: its file also answers the addresses without a file of their own (cart, account,
 * a coffee added today), and a fixed canonical would tell Google they are all the home page. The app adds the right one.
 */
export function renderHead(page: SeoPage): string {
  const title = escapeHtml(fullTitle(page.title));
  const description = escapeHtml(page.description);
  const image = escapeHtml(absoluteUrl(page.image));
  const isFallback = page.path === "/";
  const crumbs = crumbsFor(page);
  const meta = (key: "name" | "property", name: string, content: string) => `<meta data-rh="true" ${key}="${name}" content="${content}" />`;
  return [
    `<title data-rh="true">${title}</title>`,
    meta("name", "description", description),
    // Lets Google show the large picture of the page instead of a thumbnail.
    meta("name", "robots", "index, follow, max-image-preview:large"),
    ...(isFallback ? [] : [`<link data-rh="true" rel="canonical" href="${absoluteUrl(page.path)}" />`]),
    meta("property", "og:type", page.type),
    meta("property", "og:locale", "pt_BR"),
    meta("property", "og:site_name", STORE.name),
    ...(isFallback ? [] : [meta("property", "og:url", absoluteUrl(page.path))]),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:image", image),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:image:alt", escapeHtml(page.imageAlt)),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
    meta("name", "twitter:image", image),
    ...(page.jsonLd ? [`<script data-rh="true" type="application/ld+json">${scriptJson(page.jsonLd)}</script>`] : []),
    ...(crumbs.length ? [`<script data-rh="true" type="application/ld+json">${scriptJson(breadcrumbJsonLd(crumbs))}</script>`] : []),
  ].join("\n    ");
}

const MARK_TAGS = { bold: "strong", italic: "em" } as const;
const renderRuns = (text: string) => textRuns(text).map(({ text: words, mark }) => (mark ? `<${MARK_TAGS[mark]}>${escapeHtml(words)}</${MARK_TAGS[mark]}>` : escapeHtml(words))).join("");
const renderItems = (items: readonly string[]) => items.map((item) => `<li>${renderRuns(item)}</li>`).join("");

function renderTable({ caption, head, rows }: Omit<StoreTable, "caption" | "head"> & { caption?: string; head: readonly string[] | null }): string {
  const cells = (row: readonly string[], tag: "th" | "td") => `<tr>${row.map((cell) => `<${tag}>${renderRuns(cell)}</${tag}>`).join("")}</tr>`;
  return `<table>${caption ? `<caption>${escapeHtml(caption)}</caption>` : ""}${head ? `<thead>${cells(head, "th")}</thead>` : ""}<tbody>${rows.map((row) => cells(row, "td")).join("")}</tbody></table>`;
}

function renderBlock(block: ArticleBlock): string {
  switch (block.type) {
    case "heading": return `<h${block.level}>${renderRuns(block.text)}</h${block.level}>`;
    case "paragraph": return `<p>${renderRuns(block.text)}</p>`;
    case "list": return `<ul>${renderItems(block.items)}</ul>`;
    case "steps": return `<ol>${renderItems(block.items)}</ol>`;
    case "table": return renderTable(block);
  }
}

/** The same content without the design, for readers and assistants that do not run JavaScript. */
export function renderBody(page: SitePage): string {
  const links = SITE_PAGES.filter((item) => !item.unlisted && item.path !== page.path)
    .map((item) => `<li><a href="${item.path}">${escapeHtml(item.heading)}</a></li>`).join("");
  const text = [...page.text.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`), ...(page.blocks ?? []).map(renderBlock), ...(page.tables ?? []).map(renderTable)].join("");
  return `<noscript><main><h1>${escapeHtml(page.heading)}</h1>${text}<p>Para comprar por aqui, ative o JavaScript do navegador.</p><ul>${links}</ul></main></noscript>`;
}

export function pageHtml(template: string, page: SitePage): string {
  if (!HEAD_BLOCK.test(template) || !BODY_BLOCK.test(template)) throw new Error("index.html lost the seo:head or seo:body marks");
  // WHY functions: a "$&" inside a text would be read as a replacement pattern.
  return template
    .replace(HEAD_BLOCK, () => `<!-- seo:head -->\n    ${renderHead(page)}\n    <!-- /seo:head -->`)
    .replace(BODY_BLOCK, () => `<!-- seo:body -->${renderBody(page)}<!-- /seo:body -->`);
}

export function sitemapXml(pages: readonly SeoPage[] = SITE_PAGES): string {
  const rows = pages.filter((page) => !page.unlisted).map((page) => `  <url><loc>${absoluteUrl(page.path)}</loc><lastmod>${page.updated}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}
