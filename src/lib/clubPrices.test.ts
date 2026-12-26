import { describe, expect, it } from "vitest";
import { CLUB_CHECKOUT, CLUB_PRICES, clubPlanOf, clubPriceProblem } from "../../supabase/functions/_shared/clubPrices";
import { PLANS } from "../../supabase/functions/_shared/tiaoChat";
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
    for (const plan of CLUB_PLANS) {
      const { priceId, valor } = CLUB_CHECKOUT[plan.tipo];
      expect(CLUB_PRICES[priceId]).toBe(plan.tipo);
      expect(valor).toBe(plan.price);
      expect(PLANS.find((item) => item.id === plan.tipo)).toMatchObject({ preco: plan.price, pacotes: plan.packs });
    }
  });

  it("should only open with prices that exist at Stripe", () => {
    for (const { priceId } of Object.values(CLUB_CHECKOUT)) expect(priceId).toMatch(/^price_1[A-Za-z0-9]{23}$/);
  });

  it("should still recognise who subscribed with the prices of before", () => {
    expect(clubPlanOf(subscription("price_1Ts5aNK7VFRW1YcZiDHE58aM"))).toBe("trimestral");
    expect(clubPlanOf(subscription("price_1Ts5aOK7VFRW1YcZarRopK2n"))).toBe("semestral");
  });
});

describe("clubPriceProblem", () => {
  const price = { active: true, unit_amount: 9990, product: { active: true } };

  it("should stay quiet when Stripe sells the plan for the price of the store", () => {
    expect(clubPriceProblem(price, 99.9)).toBeNull();
    expect(clubPriceProblem({ ...price, product: "prod_1" }, 99.9)).toBeNull();
  });

  it.each([
    ["the price is switched off", { active: false }, /preço está desativado/],
    ["the product is switched off", { product: { active: false } }, /produto está desativado/],
    ["the amounts differ", { unit_amount: 10900 }, /mostra R\$ 99,90 e o Stripe cobra R\$ 109,00/],
  ])("should warn when %s", (_case, patch, message) => expect(clubPriceProblem({ ...price, ...patch }, 99.9)).toMatch(message));
});
