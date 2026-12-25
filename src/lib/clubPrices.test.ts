import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CLUB_PRICES, clubPlanOf } from "../../supabase/functions/_shared/clubPrices";
import { CLUB_PLANS } from "./clubPlans";

const subscription = (id?: string) => ({ items: { data: [{ price: id ? { id } : null }] } });

describe("clubPlanOf", () => {
  it("should recognise each price of the club", () => {
    for (const [price, plan] of Object.entries(CLUB_PRICES)) expect(clubPlanOf(subscription(price))).toBe(plan);
  });

  it.each([["price_of_another_product"], ["toString"], [undefined]])("should ignore %s", (price) => expect(clubPlanOf(subscription(price))).toBeNull());

  it("should cope with a subscription without items", () => {
    expect(clubPlanOf(null)).toBeNull();
    expect(clubPlanOf({ items: { data: [] } })).toBeNull();
  });

  it("should charge the plans shown in the store with the same prices", () => {
    const checkout = readFileSync(resolve(process.cwd(), "supabase/functions/create-subscription-checkout/index.ts"), "utf8");
    for (const plan of CLUB_PLANS) {
      const [, priceId, value] = checkout.match(new RegExp(`${plan.tipo}:\\s*\\{ priceId: "(\\w+)", valor: (\\d+) \\}`)) ?? [];
      expect(CLUB_PRICES[priceId]).toBe(plan.tipo);
      expect(Number(value)).toBe(plan.price);
    }
  });
});
