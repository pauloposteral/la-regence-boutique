import { describe, expect, it } from "vitest";
import type { Produto } from "@/hooks/useProdutos";
import { CLUB_PLANS, cupsPerMonth, planForCups, planFromParam } from "./clubPlans";
import { grindFromParam, weightLabel } from "./grind";
import { isCoffee, sortForStorefront } from "./catalog";
import { hidesTiao, keepsTiaoQuiet, packGrams, productLink, suggestCoffee, brewMethod } from "./tiaoGuide";

const product = (over: Partial<Produto>): Produto => ({
  id: over.slug ?? "x", nome: "Café", slug: "x", descricao: null, descricao_sensorial: null, notas_sensoriais: null, sca_score: null,
  variedade: null, processo: null, origem: null, altitude: null, safra: null, tipo_torra: null, corpo: null, acidez: null, docura: null,
  retrogosto: null, preco: 10, preco_promocional: null, estoque: 5, destaque: false, categoria_id: null,
  categoria: { nome: "Cafés Especiais", slug: "cafes-especiais" }, imagens: [], ...over,
});
const mel = product({ slug: "lr-mel-500g", nome: "LR Mel 500 g", preco: 79.9 });
const caramelo = product({ slug: "lr-caramelo-250g", nome: "LR Caramelo 250 g", preco: 44.9 });
const mug = product({ slug: "caneca", nome: "Caneca 380ml", categoria: { nome: "Acessórios", slug: "acessorios" } });

describe("clube", () => {
  it.each([[1, 1], [2, 2], [3, 3], [8, 3], [0, 1]])("covers %s cups a day with %s pack(s)", (cups, packs) => expect(planForCups(cups).packs).toBe(packs));
  it("counts 25 cups of 100 ml per pack", () => expect(cupsPerMonth(CLUB_PLANS[0])).toBe(25));
  it("only accepts plans that exist from the address", () => {
    expect(planFromParam("semestral")).toBe("semestral");
    expect(planFromParam("vitalicio")).toBeNull();
    expect(planFromParam(null)).toBeNull();
  });
});

describe("guia do Tião", () => {
  it("suggests the smallest pack to try", () => expect(suggestCoffee([mel, caramelo, mug], "provar")?.slug).toBe("lr-caramelo-250g"));
  it("suggests the best price per gram for every day", () => expect(suggestCoffee([caramelo, mel, mug], "todo_dia")?.slug).toBe("lr-mel-500g"));
  it("never suggests a sold-out coffee", () => expect(suggestCoffee([{ ...mel, estoque: 0 }, caramelo], "todo_dia")?.slug).toBe("lr-caramelo-250g"));
  it("suggests nothing when there is no coffee to sell", () => expect(suggestCoffee([{ ...mel, estoque: 0 }, mug], "provar")).toBeUndefined());
  it.each([["LR Mel 500 g", 500], ["Café 1kg", 1000], ["Caneca 380ml", null], ["Drip", null]])("reads the weight of %s", (name, grams) => expect(packGrams(name)).toBe(grams));
  it("opens the product with the grind chosen", () => expect(productLink("lr-mel-500g", brewMethod("prensa"))).toBe("/cafe/lr-mel-500g?moagem=grossa"));
  it.each([["/checkout", true], ["/admin/pedidos", true], ["/video", true], ["/", false], ["/cafe/checkout", false]])("hides on %s: %s", (path, hidden) => expect(hidesTiao(path)).toBe(hidden));
  it.each([["/assinatura", true], ["/cafe/lr-mel-500g", true], ["/", false], ["/cafes", false], ["/blog", false]])("does not speak first over the buttons of %s: %s", (path, quiet) => expect(keepsTiaoQuiet(path)).toBe(quiet));
});

describe("vitrine", () => {
  it("keeps sold-out products last and featured ones first", () => {
    const sold = product({ slug: "a", estoque: 0, destaque: true });
    const plain = product({ slug: "b" });
    const featured = product({ slug: "c", destaque: true });
    expect(sortForStorefront([sold, plain, featured]).map((p) => p.slug)).toEqual(["c", "b", "a"]);
  });
  it("tells coffee from accessories", () => { expect(isCoffee(mel)).toBe(true); expect(isCoffee(mug)).toBe(false); });
  it("ignores an unknown grind in the address", () => { expect(grindFromParam("fina")).toBe("fina"); expect(grindFromParam("pó")).toBeNull(); });
  it("writes weights in Portuguese", () => { expect(weightLabel(500)).toBe("500 g"); expect(weightLabel(1500)).toBe("1,5 kg"); });
});
