import { beforeEach, describe, expect, it } from "vitest";
import { keepQuickOrder, quickBuySearch, quickOrderLink, readQuickBuy, withoutQuickBuy } from "./quickBuy";

describe("quick purchase address", () => {
  it("should carry the coffee, the grind and the packs, keeping what the page already had", () => {
    const search = quickBuySearch("?torra=media", { slug: "lr-caramelo-250g", grind: "media", packs: 3 });
    expect(search).toBe("?torra=media&comprar=lr-caramelo-250g&moagem=media&pacotes=3");
    expect(readQuickBuy(new URLSearchParams(search))).toEqual({ slug: "lr-caramelo-250g", grind: "media", packs: 3 });
  });
  it("should round-trip grams, replace a previous weight and leave other page filters intact", () => {
    const request = { slug: "cafe-teste", grind: "media", weight: 500, packs: 2 } as const;
    const search = quickBuySearch("?torra=media&comprar=cafe-teste&peso=250", request);
    expect(readQuickBuy(new URLSearchParams(search))).toEqual(request);
    expect(withoutQuickBuy(search)).toBe("?torra=media");
    expect(quickBuySearch(search, { slug: "carrinho" })).toBe("?torra=media&comprar=carrinho");
  });
  it("should ignore malformed, non-positive or unsafe gram values", () => {
    for (const value of ["", "0", "-500", "500.5", "500g", "5e2", "9007199254740993"]) {
      expect(readQuickBuy(new URLSearchParams(`comprar=cafe-teste&peso=${value}`))).toEqual({ slug: "cafe-teste", grind: null, packs: 1 });
    }
  });
  it("should ignore a strange quantity or grind written by hand", () => {
    expect(readQuickBuy(new URLSearchParams("comprar=lr-mel-500g&moagem=po&pacotes=-4"))).toEqual({ slug: "lr-mel-500g", grind: null, packs: 1 });
    expect(readQuickBuy(new URLSearchParams("comprar=../admin"))).toBeNull();
    expect(readQuickBuy(new URLSearchParams(""))).toBeNull();
  });
  it("should leave the page as it was when it closes", () => {
    expect(withoutQuickBuy("?torra=media&comprar=lr-caramelo-250g&moagem=media&pacotes=3")).toBe("?torra=media");
    expect(withoutQuickBuy("?comprar=lr-caramelo-250g")).toBe("");
  });
});

describe("quick order", () => {
  beforeEach(() => sessionStorage.clear());
  it("should be known by its number, so paying it does not empty the cart", () => {
    keepQuickOrder("order-1", { slug: "lr-mel-500g", grind: "graos", packs: 1 });
    expect(quickOrderLink("order-1")).toBe("/?comprar=lr-mel-500g&moagem=graos&pacotes=1");
    expect(quickOrderLink("order-2")).toBeNull();
    expect(quickOrderLink(null)).toBeNull();
  });
});
