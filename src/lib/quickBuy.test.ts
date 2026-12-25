import { beforeEach, describe, expect, it } from "vitest";
import { keepQuickOrder, quickBuySearch, quickOrderLink, readQuickBuy, withoutQuickBuy } from "./quickBuy";

describe("quick purchase address", () => {
  it("should carry the coffee, the grind and the packs, keeping what the page already had", () => {
    const search = quickBuySearch("?torra=media", { slug: "lr-caramelo-250g", grind: "media", packs: 3 });
    expect(search).toBe("?torra=media&comprar=lr-caramelo-250g&moagem=media&pacotes=3");
    expect(readQuickBuy(new URLSearchParams(search))).toEqual({ slug: "lr-caramelo-250g", grind: "media", packs: 3 });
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
