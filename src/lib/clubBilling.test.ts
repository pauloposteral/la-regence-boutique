import { describe, expect, it } from "vitest";
import { invoiceSubscriptionId, periodEndOf, unpaidInvoice } from "../../supabase/functions/_shared/clubBilling";

const DAY = 86_400;
const NOW = 1_766_700_000;
const invoice = (patch = {}) => ({ id: "in_1", status: "open", amount_remaining: 5900, attempted: true, status_transitions: { finalized_at: NOW - 2 * DAY }, ...patch });

describe("unpaidInvoice", () => {
  it("should report an invoice that is still open a day after it closed", () => {
    expect(unpaidInvoice(invoice(), NOW)).toEqual({ id: "in_1", amount: 59, since: NOW - 2 * DAY, reason: "recusada" });
  });

  it("should tell a refused charge from one that was never tried", () => {
    expect(unpaidInvoice(invoice({ attempted: false }), NOW)?.reason).toBe("sem_tentativa");
  });

  it("should count an invoice that Stripe gave up on", () => {
    expect(unpaidInvoice(invoice({ status: "uncollectible" }), NOW)?.id).toBe("in_1");
  });

  it.each([
    ["paid", { status: "paid", amount_remaining: 0 }],
    ["void", { status: "void" }],
    ["draft", { status: "draft" }],
    ["free of charge", { amount_remaining: 0 }],
    ["closed a few hours ago", { status_transitions: { finalized_at: NOW - 3600 } }],
    ["without a closing date", { status_transitions: null }],
  ])("should stay quiet when the invoice is %s", (_case, patch) => expect(unpaidInvoice(invoice(patch), NOW)).toBeNull());
});

describe("invoiceSubscriptionId", () => {
  it.each([
    ["the shape of the endpoint", { subscription: "sub_1" }],
    ["an expanded subscription", { subscription: { id: "sub_1" } }],
    ["the shape of the newer API", { parent: { subscription_details: { subscription: "sub_1" } } }],
  ])("should read %s", (_case, value) => expect(invoiceSubscriptionId(value)).toBe("sub_1"));

  it("should be null for an invoice that is not of a subscription", () => expect(invoiceSubscriptionId({})).toBeNull());
});

describe("periodEndOf", () => {
  it("should read the date from the subscription or from its item", () => {
    expect(periodEndOf({ current_period_end: 10 })).toBe(10);
    expect(periodEndOf({ items: { data: [{ current_period_end: 20 }] } })).toBe(20);
    expect(periodEndOf({ items: { data: [] } })).toBeNull();
  });
});
