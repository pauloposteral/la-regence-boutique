import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { pageHtml, sitemapXml } from "./seoHtml";
import { SITE_PAGES } from "./sitePages";

/** Writes one HTML file per public address and the sitemap, after the bundle is ready. */
export function seoPlugin(): Plugin {
  let outDir = "";
  return {
    name: "la-regence-seo",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: (html) => pageHtml(html, SITE_PAGES.find((page) => page.path === "/")!),
    closeBundle() {
      if (this.meta.watchMode) return;
      const template = readFileSync(join(outDir, "index.html"), "utf8");
      for (const page of SITE_PAGES) {
        if (page.path === "/") continue;
        const file = join(outDir, page.path, "index.html");
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, pageHtml(template, page));
      }
      writeFileSync(join(outDir, "sitemap.xml"), sitemapXml());
    },
  };
}
