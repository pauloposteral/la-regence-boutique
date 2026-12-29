import { useState } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_FORM } from "@/components/checkout/types";
import { useQuickPurchase, type AppliedCoupon } from "./useQuickPurchase";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));

const options = [{ id: "1", name: "PAC", company: "Correios", price: 18.2 }];
const accepted = { data: { options, coupon: { valid: true, tipo: "desconto", desconto: 10 } } };

function useCartPurchase() {
  const [coupon, setCoupon] = useState<AppliedCoupon | null>({ code: "CASA10", type: "desconto", discount: 5 });
  return useQuickPurchase({
    items: [{ produtoId: "p", nome: "Mel", slug: "mel", preco: 44.9, quantidade: 2 }],
    coupon, again: null, form: { ...EMPTY_FORM, cep: "16901-100", estado: "SP" },
    update: () => {}, quoting: true, remember: false,
    onCoupon: (preview) => setCoupon(preview.valid ? { code: "CASA10", type: preview.tipo, discount: preview.desconto } : null),
  });
}

describe("cart coupon when Pix shipping arrives before the card quote", () => {
  afterEach(() => { cleanup(); invoke.mockReset(); });

  it("should use the confirmed discount before offering Pix", async () => {
    invoke.mockImplementation((_name, { body }) => body.metodo_pagamento === "card" ? new Promise(() => {}) : accepted);
    const { result } = renderHook(useCartPurchase);
    await waitFor(() => expect(result.current.offers.pix.quote.fresh).toBe(true));
    // (89.80 - 10) less 10% for Pix, plus 18.20 shipping.
    expect(result.current.offers.pix.total).toBe(90.02);
    expect(result.current.offers.card.total).toBeNull();
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("should re-quote without a rejected coupon and ignore the old card reply", async () => {
    let finishCard!: (reply: typeof accepted) => void;
    const pending = new Promise<typeof accepted>((resolve) => { finishCard = resolve; });
    invoke.mockImplementation((_name, { body }) => {
      if (!body.cupom_codigo) return { data: { options } };
      return body.metodo_pagamento === "card" ? pending : { data: { options, coupon: { valid: false } } };
    });
    const { result } = renderHook(useCartPurchase);
    await waitFor(() => expect(result.current.offers.pix.total).toBe(99.02));
    await act(async () => { finishCard(accepted); });
    expect(result.current.offers.card.total).toBe(108);
    expect(result.current.offers.pix.total).toBe(99.02);
    expect(invoke.mock.calls.map(([name, { body }]) => [name, body.cupom_codigo])).toEqual([
      ["calcular-frete", "CASA10"], ["calcular-frete", "CASA10"],
      ["calcular-frete", null], ["calcular-frete", null],
    ]);
  });
});
