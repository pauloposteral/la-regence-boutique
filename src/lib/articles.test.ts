import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDES } from "@/content/guides";
import { articleBlocks } from "./article";
import { guideBySlug, withGuides } from "./articles";
import { localSrcSet } from "./productPhotos";

const published = (slug: string) => ({ slug, titulo: "Do painel", resumo: null, imagem_url: null, created_at: "2026-09-08", updated_at: "2026-09-08" });

describe("withGuides", () => {
  it("should bring the guides of the code together with the articles of the admin", () => {
    const all = withGuides([published("moagem-guia-completo")]);
    expect(all).toHaveLength(GUIDES.length + 1);
    expect(all.at(-1)?.slug).toBe("moagem-guia-completo");
  });

  it("should give the address to the admin when both have it", () => {
    const all = withGuides([published(GUIDES[0].slug)]);
    expect(all.filter((article) => article.slug === GUIDES[0].slug).map((article) => article.titulo)).toEqual(["Do painel"]);
  });

  it("should not find a guide that does not exist", () => expect(guideBySlug("nao-existe")).toBeUndefined());
});

describe.each(GUIDES.map((guide) => [guide.slug, guide] as const))("guide %s", (_slug, guide) => {
  it("should have every size of its photo and its share picture", () => {
    for (const entry of localSrcSet(guide.imagem_url)!.split(", ")) expect(existsSync(join(process.cwd(), "public", entry.split(" ")[0]))).toBe(true);
    expect(existsSync(join(process.cwd(), "public", guide.seo.image))).toBe(true);
  });

  it("should have tables with the same number of cells in every line", () => {
    const tables = articleBlocks(guide.conteudo).filter((block) => block.type === "table");
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) for (const row of table.rows) expect(row).toHaveLength(table.head?.length ?? 2);
  });

  it("should not carry an em dash or the old name of the house", () => {
    expect(guide.conteudo + guide.titulo + guide.resumo + guide.seo.description).not.toMatch(/—|Régence/);
  });
});
