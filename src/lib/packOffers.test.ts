import { describe, expect, it } from "vitest";
import { packOffers } from "./packOffers";

describe("packOffers", () => {
  it("should offer the smallest quantities that free the shipping in São Paulo and in Brazil", () => {
    expect(packOffers(44.9, 9999).map(({ packs, freeIn }) => [packs, freeIn])).toEqual([[1, null], [3, "saoPaulo"], [4, "brazil"]]);
  });

  // WHY: paying with Pix takes 10% off and the free shipping is measured after it: 2 × R$ 79,90 is R$ 143,82, under R$ 150.
  it("should only promise what is true with Pix as well", () => {
    expect(packOffers(79.9, 9999).map(({ packs, freeIn }) => [packs, freeIn])).toEqual([[1, null], [2, "saoPaulo"], [3, "brazil"]]);
  });

  it("should show the best promise once when one quantity reaches both", () => {
    expect(packOffers(160, 9999).map(({ packs, freeIn }) => [packs, freeIn])).toEqual([[1, "saoPaulo"], [2, "brazil"]]);
    expect(packOffers(200, 9999).map(({ packs, freeIn }) => [packs, freeIn])).toEqual([[1, "brazil"]]);
  });

  it("should not offer more than there is in stock", () => {
    expect(packOffers(44.9, 3).map(({ packs }) => packs)).toEqual([1, 3]);
  });

  it("should not turn a cheap item into a pile", () => {
    expect(packOffers(5, 9999).map(({ packs }) => packs)).toEqual([1]);
  });

  it.each([[NaN], [0], [-1]])("should offer nothing for the price %s", (price) => expect(packOffers(price, 9999)).toEqual([]));

  it("should give the total in reais", () => expect(packOffers(44.9, 9999)[1].total).toBe(134.7));
});
