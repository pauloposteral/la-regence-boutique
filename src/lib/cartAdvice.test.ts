import { describe, expect, it } from "vitest";
import type { CartItem } from "@/contexts/CartContext";
import { adviceFor, missingForFree, regionOf } from "./cartAdvice";

const caramelo = (quantidade: number): CartItem => ({ produtoId: "c", nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: 49.9, quantidade, peso: 250 });
const mel = (quantidade: number): CartItem => ({ produtoId: "m", nome: "LR Mel 500 g", slug: "lr-mel-500g", preco: 89.9, quantidade, peso: 500 });

describe("advice of the cart", () => {
  it("should know São Paulo by the CEP and promise only the national rule without one", () => {
    expect(regionOf("16901100")).toBe("saoPaulo");
    expect(regionOf("20040002")).toBe("brazil");
    expect(regionOf("")).toBe("brazil");
  });
  it("should measure the free shipping after the discount of the Pix, as the server does", () => {
    // 3 packs are 149.70 by card and 134.73 by Pix.
    expect(missingForFree(149.7, 0, "saoPaulo")).toBe(0);
    expect(missingForFree(149.7, 0, "brazil")).toBeCloseTo(15.27);
  });
  it("should suggest the smallest number of packs that frees the shipping", () => {
    expect(adviceFor([caramelo(2)], 99.8, 0, "saoPaulo")).toMatchObject({ kind: "freeShipping", packs: 1, cost: 49.9, region: "saoPaulo" });
  });
  it("should choose the cheapest way among the coffees of the cart", () => {
    expect(adviceFor([caramelo(1), mel(1)], 139.8, 0, "brazil")).toMatchObject({ item: { produtoId: "c" }, packs: 1 });
  });
  it("should stay quiet when the free shipping is far or the stock does not reach", () => {
    expect(adviceFor([caramelo(1)], 49.9, 0, "brazil")).toBeNull();
    expect(adviceFor([caramelo(2)], 99.8, 0, "saoPaulo", () => 2)).toBeNull();
  });
  it("should never offer a plan of the club that costs more than the cart", () => {
    // 3 loose packs cost 149.70 and the plan of 3 costs 129.90; with a coupon of 25 the loose ones win.
    expect(adviceFor([caramelo(3)], 149.7, 0, "saoPaulo")).toEqual({ kind: "club", packs: 3, price: 129.9 });
    expect(adviceFor([caramelo(3)], 149.7, 25, "saoPaulo")).toBeNull();
  });
});
