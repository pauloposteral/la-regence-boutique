import { describe, expect, it, vi } from "vitest";
import { releasePayment, type PaymentGateway } from "../../supabase/functions/_shared/orderRefund";

const gateway = (patch: Partial<PaymentGateway> = {}): PaymentGateway => ({
  cancel: vi.fn(async () => undefined),
  statusOf: vi.fn(async () => "succeeded"),
  refund: vi.fn(async () => ({ status: "succeeded" })),
  ...patch,
});
const boom = (code?: string) => async () => { throw Object.assign(new Error("stripe"), { code }); };

describe("releasePayment", () => {
  it("should cancel a Pix that nobody paid yet, without a refund", async () => {
    const stripe = gateway();
    expect(await releasePayment(stripe, { status: "pendente", paymentIntent: "pi_1" })).toBe("sem_pagamento");
    expect(stripe.cancel).toHaveBeenCalledWith("pi_1");
    expect(stripe.refund).not.toHaveBeenCalled();
  });

  it("should refund when the Pix was paid while the customer cancelled", async () => {
    const stripe = gateway({ cancel: boom() });
    expect(await releasePayment(stripe, { status: "pendente", paymentIntent: "pi_1" })).toBe("devolvido");
    expect(stripe.refund).toHaveBeenCalledWith("pi_1");
  });

  it("should not refund a pending order whose payment was already closed", async () => {
    const stripe = gateway({ cancel: boom(), statusOf: async () => "canceled" });
    expect(await releasePayment(stripe, { status: "pendente", paymentIntent: "pi_1" })).toBe("sem_pagamento");
    expect(stripe.refund).not.toHaveBeenCalled();
  });

  it.each(["succeeded", "pending"])("should count a refund that Stripe reports as %s", async (status) => {
    expect(await releasePayment(gateway({ refund: async () => ({ status }) }), { status: "pago", paymentIntent: "pi_1" })).toBe("devolvido");
  });

  it("should count a payment that had already been refunded", async () => {
    expect(await releasePayment(gateway({ refund: boom("charge_already_refunded") }), { status: "pago", paymentIntent: "pi_1" })).toBe("devolvido");
  });

  it.each([
    ["Stripe refuses, as when the account has no balance", { refund: boom("insufficient_funds") }],
    ["the refund comes back failed", { refund: async () => ({ status: "failed" }) }],
    ["the refund comes back canceled", { refund: async () => ({ status: "canceled" }) }],
  ])("should say that the money did not go back when %s", async (_case, patch) => {
    expect(await releasePayment(gateway(patch), { status: "pago", paymentIntent: "pi_1" })).toBe("nao_devolvido");
  });

  it("should not hide an unpaid check that failed", async () => {
    expect(await releasePayment(gateway({ cancel: boom(), statusOf: boom() }), { status: "pendente", paymentIntent: "pi_1" })).toBe("nao_devolvido");
  });

  it("should ask for help when a paid order has no payment on record", async () => {
    expect(await releasePayment(gateway(), { status: "pago", paymentIntent: null })).toBe("nao_devolvido");
    expect(await releasePayment(gateway(), { status: "pendente", paymentIntent: null })).toBe("sem_pagamento");
  });
});
