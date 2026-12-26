import { describe, expect, it } from "vitest";
import { DEFAULT_INPUTS, checkInputs, packCost, priceFor, pricingTable, saleResult, shippingFor } from "../../supabase/functions/_shared/pricing";

describe("packCost", () => {
  it("should turn a bag of R$ 2.600 with 15% of loss into R$ 17,75 for 250 g", () => {
    // 2600 / 60 = 43,33 the green kilo; / 0,85 = 50,98 the roasted one; a quarter = 12,75; plus the pack of R$ 5.
    expect(packCost(250, DEFAULT_INPUTS)).toBe(17.75);
    expect(packCost(500, DEFAULT_INPUTS)).toBe(30.49);
  });
});

describe("saleResult", () => {
  const goods = packCost(250, DEFAULT_INPUTS);
  it("should charge fee and tax over the shipping the customer pays", () => {
    const sale = saleResult({ price: 44.9, goods, payment: "card", shipping: 15.64, shippingOnTop: true }, DEFAULT_INPUTS);
    expect(sale).toMatchObject({ charged: 60.54, fee: 2.81, tax: 4.84, left: 16.5 });
    expect(sale.margin).toBeCloseTo(36.75, 1);
  });
  it("should take the discount of the Pix from what is left", () => {
    const sale = saleResult({ price: 44.9, goods, payment: "pix", shipping: 15.64, shippingOnTop: true }, DEFAULT_INPUTS);
    expect(sale).toMatchObject({ charged: 56.05, fee: 0.67, tax: 4.48, left: 14.51 });
  });
  it("should pay the shipping out of the price in the club", () => {
    const sale = saleResult({ price: 59, goods, payment: "club", shipping: 22.2, shippingOnTop: false }, DEFAULT_INPUTS);
    expect(sale).toMatchObject({ charged: 59, fee: 3.16, tax: 4.72, left: 8.17 });
  });
});

describe("priceFor", () => {
  it.each([["card", true], ["pix", true], ["club", false]] as const)("should leave at least the margin asked, by %s", (payment, shippingOnTop) => {
    const sale = { goods: 17.75, payment, shipping: 18.71, shippingOnTop };
    const price = priceFor(30, sale, DEFAULT_INPUTS)!;
    expect(String(price)).toMatch(/\.9$/);
    expect(saleResult({ ...sale, price }, DEFAULT_INPUTS).margin).toBeGreaterThanOrEqual(29.9);
    expect(saleResult({ ...sale, price: price - 1.01 }, DEFAULT_INPUTS).margin).toBeLessThan(30);
  });
  it("should say there is no price when nothing would be left", () => {
    expect(priceFor(90, { goods: 17.75, payment: "card", shipping: 15, shippingOnTop: false }, DEFAULT_INPUTS)).toBeNull();
  });
});

describe("pricingTable", () => {
  it("should show every coffee and every plan near and far", () => {
    const table = pricingTable([{ nome: "LR Caramelo 250 g", price: 44.9, grams: 250 }], [{ nome: "3 pacotes", price: 189, packs: 3 }], DEFAULT_INPUTS);
    expect(table.loose[0].near.left).toBe(16.5);
    expect(table.club[0].far.shipping).toBe(29.72);
    expect(table.club[0].near.left).toBeGreaterThan(table.club[0].far.left);
  });
  it("should use the quote of the weight", () => expect([shippingFor(250, "near"), shippingFor(500, "near"), shippingFor(1000, "far")]).toEqual([15.64, 18.71, 29.72]));
});

describe("checkInputs", () => {
  it.each([[{ greenBag: 26 }], [{ roastLoss: 60 }], [{ tax: 50 }], [{ box: -1 }], [{ pack: Number.NaN }]])("should refuse %o", (wrong) => expect(checkInputs({ ...DEFAULT_INPUTS, ...wrong })).toBeTruthy());
  it("should accept what Paulo said", () => expect(checkInputs(DEFAULT_INPUTS)).toBeNull());
});
