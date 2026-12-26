import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Produto } from "@/hooks/useProdutos";
import { articlePhoto } from "./articlePhoto";
import { coffeeName } from "./catalog";
import { FAQ_SECTIONS, faqJsonLd } from "./faq";
import { productJsonLd } from "./productJsonLd";
import { FREE_SHIPPING, STORE } from "./storeInfo";
import { RETURNS_TABLE } from "./storeTables";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const product = { id: "p1", nome: "LR Mel 500 g", slug: "lr-mel-500g", descricao: "Café", preco: 79.9, preco_promocional: null, estoque: 3, imagens: [{ url: "/images/loja/mel.webp", alt_text: null, principal: true }] } as unknown as Produto;

describe("productJsonLd", () => {
  it("should publish the real price, an absolute photo and the stock", () => {
    const data = productJsonLd(product, undefined, new Date("2026-12-25T12:00:00Z"));
    expect(data.offers).toMatchObject({ price: "79.90", priceCurrency: "BRL", priceValidUntil: "2027-01-24", availability: "https://schema.org/InStock" });
    // Google shows the first ones: the whole pack in a square and in the wide picture, made for it.
    expect(data.image).toEqual(["/og/lr-mel-500g-quadrado-v3.jpg", "/og/lr-mel-500g-v3.jpg", "/images/loja/mel.webp"].map((path) => STORE.siteUrl + path));
    expect(productJsonLd({ ...product, slug: "outro" }, undefined).image).toEqual([`${STORE.siteUrl}/images/loja/mel.webp`]);
    expect(productJsonLd({ ...product, estoque: 0 }, undefined).offers.availability).toBe("https://schema.org/OutOfStock");
  });

  it("should tell the return policy that the page of the store promises", () => {
    expect(productJsonLd(product, undefined).offers.hasMerchantReturnPolicy).toMatchObject({ merchantReturnDays: 7, applicableCountry: "BR", merchantReturnLink: `${STORE.siteUrl}/trocas` });
    expect(RETURNS_TABLE.rows[0][1]).toContain("7 dias");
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
});
