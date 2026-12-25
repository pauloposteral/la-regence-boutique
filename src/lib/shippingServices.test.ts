import { describe, expect, it } from "vitest";
import { freeShippingService, offeredServices } from "../../supabase/functions/_shared/shippingServices";

const quote = [
  { id: 36, name: "Standard", price: "11.06" }, { id: "1", name: "PAC", price: "15.64" },
  { id: "15", name: "Expresso", price: "28.00" }, { id: 2, name: "SEDEX", price: "19.19" },
];

describe("offeredServices", () => {
  it("should offer PAC and SEDEX, the cheapest first", () => {
    expect(offeredServices(quote, false).map((s) => s.name)).toEqual(["PAC", "SEDEX"]);
  });
  it("should offer only the cheapest when the store pays", () => {
    expect(offeredServices(quote, true).map((s) => s.name)).toEqual(["PAC"]);
  });
  it("should fall back to the other carriers when the Correios give no price", () => {
    expect(offeredServices(quote.filter((s) => !["1", "2"].includes(String(s.id))), false).map((s) => s.name)).toEqual(["Standard", "Expresso"]);
  });
  it("should offer nothing when there is no quote", () => expect(offeredServices([], true)).toEqual([]));
});

describe("freeShippingService", () => {
  it("should turn a free SEDEX into PAC", () => expect(freeShippingService(2)).toEqual({ id: "1", downgraded: true }));
  it("should keep the economic service", () => expect(freeShippingService("1")).toEqual({ id: "1", downgraded: false }));
  it("should accept an order without a service", () => expect(freeShippingService(undefined)).toEqual({ id: null, downgraded: false }));
});
