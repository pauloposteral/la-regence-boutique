import { describe, expect, it, vi } from "vitest";
import { pixCodeOf, pixIntent, publishableKey, stateOf } from "../../supabase/functions/_shared/insidePayment";
import { markOrderPaid } from "../../supabase/functions/_shared/orderPaid";

const ORDER = "7b70f02e-1a2b-4c3d-8e4f-123456789abc";
const waiting = { status: "requires_action", next_action: { pix_display_qr_code: { data: "00020101", image_url_svg: "https://qr.stripe.com/a.svg", expires_at: 5000 } } };

describe("payment inside the store", () => {
  it("should ask the bank for exactly the cents of the order and carry its number", () => {
    expect(pixIntent({ id: ORDER, cents: 5861, name: "Cliente", email: "a@b.c" })).toMatchObject({ amount: 5861, currency: "brl", confirm: true, metadata: { pedido_id: ORDER }, description: "Pedido 7B70F02E, La Regence" });
  });
  it("should give the code only when it is whole", () => {
    expect(pixCodeOf(waiting)).toEqual({ code: "00020101", image: "https://qr.stripe.com/a.svg", expiresAt: 5000 });
    expect(pixCodeOf({ status: "requires_payment_method" })).toBeNull();
    expect(pixCodeOf({ ...waiting, next_action: { pix_display_qr_code: { data: "x", image_url_svg: "javascript:1" } } })).toBeNull();
  });
  it("should let only a publishable key reach the browser", () => {
    expect(publishableKey("pk_live_abc123")).toBe("pk_live_abc123");
    expect(publishableKey("sk_live_abc123")).toBeNull();
    expect(publishableKey(undefined)).toBeNull();
  });
  it("should tell the page what to do with each status", () => {
    expect(["pendente", "pago", "embalando", "cancelado", "reembolsado"].map(stateOf)).toEqual(["waiting", "paid", "paid", "over", "over"]);
  });
});

/** The database in memory: only what `markOrderPaid` uses. */
function store(status: string) {
  const rows = { pedidos: [{ id: ORDER, status, total: 58.61, metodo_pagamento: "pix", email_visitante: "a@b.c", itens_pedido: [{ count: 1 }] }], produtos: [{ id: "p", estoque: 10 }], variantes: [{ id: "v", estoque: 4 }], itens_pedido: [{ pedido_id: ORDER, produto_id: "p", variante_id: "v", quantidade: 2 }] } as Record<string, Record<string, unknown>[]>;
  const invoke = vi.fn(async () => ({ data: null, error: null }));
  const from = (table: string) => {
    let found = rows[table];
    let patch: Record<string, unknown> | null = null;
    const run = () => { if (patch) found.forEach((row) => Object.assign(row, patch)); return { data: found.map((row) => ({ ...row })), error: null }; };
    const query = {
      select: () => query, update: (values: Record<string, unknown>) => { patch = values; return query; },
      eq: (column: string, value: unknown) => { found = found.filter((row) => row[column] === value); return query; },
      in: (column: string, values: unknown[]) => { found = found.filter((row) => values.includes(row[column])); return query; },
      single: async () => ({ data: run().data[0] ?? null, error: null }), maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
      then: (resolve: (answer: unknown) => unknown) => Promise.resolve(run()).then(resolve),
    };
    return query;
  };
  return { admin: { from, functions: { invoke } }, rows, invoke };
}
const paid = { orderId: ORDER, paymentIntent: "pi_1", ownerEmail: "dono@example.invalid" };

describe("an order that was paid", () => {
  it("should take from the stock and write to the customer and to the store once, even when told twice", async () => {
    const { admin, rows, invoke } = store("pendente");
    expect(await markOrderPaid(admin, paid)).toBe(true);
    expect(await markOrderPaid(admin, paid)).toBe(false);
    expect(rows.pedidos[0]).toMatchObject({ status: "pago", stripe_payment_intent: "pi_1" });
    expect(rows.produtos[0].estoque).toBe(8);
    expect(rows.variantes[0].estoque).toBe(2);
    expect(invoke).toHaveBeenCalledTimes(2);
  });
  it("should accept a Pix paid in its last second, after the store gave up on the order", async () => {
    const { admin, rows } = store("cancelado");
    expect(await markOrderPaid(admin, paid)).toBe(true);
    expect(rows.pedidos[0].status).toBe("pago");
  });
  it("should not touch an order already on its way, nor one given back", async () => {
    for (const status of ["embalando", "enviado", "reembolsado"]) {
      const { admin, rows, invoke } = store(status);
      expect(await markOrderPaid(admin, paid)).toBe(false);
      expect(rows.pedidos[0].status).toBe(status);
      expect(invoke).not.toHaveBeenCalled();
    }
  });
});
