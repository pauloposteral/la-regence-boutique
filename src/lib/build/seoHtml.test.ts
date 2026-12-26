import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SEO_PAGES, fullTitle, seoFor, seoPage } from "../seoPages";
import { STORE, absoluteUrl } from "../storeInfo";
import { pageHtml, renderBody, renderHead, sitemapXml } from "./seoHtml";
import { SITE_PAGES } from "./sitePages";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const template = read("index.html");
const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 155;

describe("SITE_PAGES", () => {
  it.each(SITE_PAGES.map((page) => [page.path, page] as const))("should fit %s in a search result", (_path, page) => {
    expect(fullTitle(page.title).length).toBeLessThanOrEqual(TITLE_LIMIT);
    expect(page.description.length).toBeGreaterThanOrEqual(70);
    expect(page.description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
  });

  it("should not repeat an address, a title or a description", () => {
    for (const key of ["path", "title", "description"] as const) {
      expect(new Set(SITE_PAGES.map((page) => page[key])).size, key).toBe(SITE_PAGES.length);
    }
  });

  it("should share a JPEG that exists", () => {
    for (const { image } of SITE_PAGES) {
      expect(image).toMatch(/^\/og\/[a-z0-9-]+\.jpg$/);
      expect(existsSync(resolve(process.cwd(), `public${image}`)), image).toBe(true);
    }
  });

  it("should fail when a page asks for an address that is not listed", () => {
    expect(() => seoFor("/nao-existe")).toThrow("/nao-existe");
  });
});

describe("pageHtml", () => {
  it("should give each address its own title, canonical, picture and heading", () => {
    for (const page of SITE_PAGES.filter((item) => item.path !== "/")) {
      const doc = parse(pageHtml(template, page));
      expect(doc.querySelectorAll("title")).toHaveLength(1);
      expect(doc.title).toBe(fullTitle(page.title));
      expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
      expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(absoluteUrl(page.path));
      expect(doc.querySelector('meta[property="og:image"]')?.getAttribute("content")).toBe(absoluteUrl(page.image));
      expect(pageHtml(template, page)).toContain("<h1>");
    }
  });

  it("should not declare a canonical in the file that answers unknown addresses", () => {
    const html = pageHtml(template, seoPage("/")!);
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain("og:url");
  });

  it("should mark every tag so the app replaces it instead of repeating it", () => {
    for (const line of renderHead(seoPage("/cafe/lr-mel-500g")!).split("\n")) expect(line).toContain('data-rh="true"');
  });

  it("should keep the text safe inside HTML and script", () => {
    const page = { ...seoPage("/faq")!, title: 'a "b" <c> $& d', jsonLd: { x: "</script><b>" } };
    const doc = parse(pageHtml(template, page));
    expect(doc.title).toBe(fullTitle(page.title));
    expect(JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)).toEqual(page.jsonLd);
  });

  it("should refuse a template without the marks", () => {
    expect(() => pageHtml("<html></html>", seoPage("/")!)).toThrow("seo:head");
  });

  it("should keep the tags written in index.html equal to the home entry", () => {
    expect(template.replace(/\s+/g, " ")).toContain(renderHead(seoPage("/")!).replace(/\s+/g, " "));
  });
});

describe("renderBody", () => {
  const body = (path: string) => parse(renderBody(SITE_PAGES.find((page) => page.path === path)!).replace(/<\/?noscript>/g, ""));

  it("should carry the whole guide, with its tables and steps", () => {
    const guide = body("/blog/cafeteira-italiana-como-usar");
    expect(guide.querySelectorAll("table").length).toBeGreaterThan(0);
    expect(guide.querySelectorAll("ol li").length).toBeGreaterThan(2);
    expect(guide.body.textContent).not.toMatch(/\*\*|##|\|/);
  });

  it.each(["/frete", "/trocas", "/assinatura", "/blog/moagem-guia-completo"])("should repeat the table of %s", (path) => {
    const rows = [...body(path).querySelectorAll("tr")].map((row) => row.children.length);
    expect(rows.length).toBeGreaterThan(2);
    expect(new Set(rows).size).toBe(1);
  });

  it("should keep the guides out of the list that travels with the first file", () => {
    expect(SITE_PAGES.length).toBeGreaterThan(SEO_PAGES.length);
    expect(read("src/lib/seoPages.ts")).not.toContain("content/guides");
  });
});

describe("sitemapXml", () => {
  it("should list only addresses that exist in the app, with the day of the last change", () => {
    const routes = [...read("src/App.tsx").matchAll(/path="([^"]+)"/g)].map((match) => match[1]);
    const rows = [...sitemapXml().matchAll(/<loc>([^<]*)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)];
    expect(rows).toHaveLength(SITE_PAGES.filter((page) => !page.unlisted).length);
    for (const [, address] of rows) {
      const page = address.slice(STORE.siteUrl.length);
      const known = routes.some((route) => route === page || (route.includes(":") && page.startsWith(route.split(":")[0]) && page.length > route.split(":")[0].length));
      expect(known, page).toBe(true);
    }
  });

  it("should be the only sitemap announced to search engines", () => {
    expect(read("public/robots.txt").match(/^Sitemap:.*$/gm)).toEqual([`Sitemap: ${STORE.siteUrl}/sitemap.xml`]);
    expect(existsSync(resolve(process.cwd(), "public/sitemap.xml"))).toBe(false);
  });
});

describe("app icon", () => {
  it("should offer only files that exist, one of them safe to crop", () => {
    const manifest = JSON.parse(read("public/manifest.json")) as { icons: { src: string; purpose: string }[] };
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
    const linked = [...template.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map((match) => match[1]);
    expect(linked.length).toBeGreaterThan(2);
    // The query is only the version: it makes the browser drop the icon it had kept.
    for (const src of [...linked, ...manifest.icons.map((icon) => icon.src)]) expect(existsSync(resolve(process.cwd(), `public${src.split("?")[0]}`)), src).toBe(true);
  });
});
