import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Produto } from "@/hooks/useProdutos";
import { articlePhoto } from "./articlePhoto";
import { coffeeName } from "./catalog";
import { FAQ_SECTIONS, faqJsonLd } from "./faq";
import { productJsonLd } from "./productJsonLd";
import { FREE_SHIPPING, STORE } from "./storeInfo";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const product = { id: "p1", nome: "LR Mel 500 g", slug: "lr-mel-500g", descricao: "Café", preco: 79.9, preco_promocional: null, estoque: 3, imagens: [{ url: "/images/loja/mel.webp", alt_text: null, principal: true }] } as unknown as Produto;

describe("productJsonLd", () => {
  it("should publish the real price, an absolute photo and the stock", () => {
    const data = productJsonLd(product, undefined, new Date("2026-12-25T12:00:00Z"));
    expect(data.offers).toMatchObject({ price: "79.90", priceCurrency: "BRL", priceValidUntil: "2027-01-24", availability: "https://schema.org/InStock" });
    expect(data.image).toEqual([`${STORE.siteUrl}/images/loja/mel.webp`]);
    expect(productJsonLd({ ...product, estoque: 0 }, undefined).offers.availability).toBe("https://schema.org/OutOfStock");
  });

  it("should not declare a rating when there is no approved review", () => {
    expect(productJsonLd(product, undefined)).not.toHaveProperty("aggregateRating");
    expect(productJsonLd(product, { media: 0, total: 0 })).not.toHaveProperty("aggregateRating");
    expect(productJsonLd(product, { media: 4.66, total: 3 })).toMatchObject({ aggregateRating: { ratingValue: 4.7, reviewCount: 3 } });
  });
});

describe("coffeeName", () => {
  it.each([["LR Mel 500 g", "LR Mel"], ["Café LR Cacau – 250g", "Café LR Cacau"], ["LR Mel 1 kg", "LR Mel"], ["LR Mel", "LR Mel"]])("should drop the weight of %s", (name, expected) => expect(coffeeName(name)).toBe(expected));
});

describe("articlePhoto", () => {
  it("should use the saved photo, or the local one when there is none or the host is gone", () => {
    expect(articlePhoto({ slug: "x", imagem_url: "https://cdn.example/x.jpg" })).toBe("https://cdn.example/x.jpg");
    expect(articlePhoto({ slug: "metodos-de-preparo", imagem_url: null })).toMatch(/^\/images\/loja\//);
    expect(articlePhoto({ slug: "outro", imagem_url: null })).toBeUndefined();
  });
});

describe("facts told in more than one place", () => {
  it("should agree on free shipping", () => {
    const answers = FAQ_SECTIONS.flatMap((section) => section.items).map((item) => item.a).join(" ");
    for (const text of [answers, read("public/llms.txt")]) {
      expect(text).toContain(`R$ ${FREE_SHIPPING.saoPaulo}`);
      expect(text).toContain(`R$ ${FREE_SHIPPING.brazil}`);
    }
  });

  it("should publish every question to search engines", () => {
    const questions = FAQ_SECTIONS.flatMap((section) => section.items);
    expect(faqJsonLd(questions).mainEntity).toHaveLength(questions.length);
  });

  it("should list in the sitemap only addresses that exist in the app", () => {
    const routes = [...read("src/App.tsx").matchAll(/path="([^"]+)"/g)].map((match) => match[1]);
    const pages = [...read("public/sitemap.xml").matchAll(/<loc>https:\/\/cafelaregence\.com\.br([^<]*)<\/loc>/g)].map((match) => match[1]);
    expect(pages.length).toBeGreaterThan(10);
    for (const page of pages) {
      const known = routes.some((route) => route === page || (route.includes(":") && page.startsWith(route.split(":")[0]) && page.length > route.split(":")[0].length));
      expect(known, page).toBe(true);
    }
  });
});
