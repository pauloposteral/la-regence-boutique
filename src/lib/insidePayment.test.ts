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
  const rows = { pedidos: [{ id: ORDER, status, total: 58.61, metodo_pagamento: "pix", email_visitante: "a@b.c", itens_pedido: [{ quantidade: 2, produtos: { nome: "Café Teste 500 g" }, variantes: { moagem: "extra_fina" } }] }], produtos: [{ id: "p", estoque: 10 }], variantes: [{ id: "v", estoque: 4 }], itens_pedido: [{ pedido_id: ORDER, produto_id: "p", variante_id: "v", quantidade: 2 }] } as Record<string, Record<string, unknown>[]>;
  const invoke = vi.fn(async (_fn: string, _options: { body: { type: string; to: string; data: Record<string, unknown> } }) => ({ data: { success: true } as { success: boolean } | null, error: null as Error | null }));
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

describe("paid order notifications", () => {
  const delivery = { destinatario: "Ana Silva", email: "ana@example.invalid", telefone: "11999990000", cpf: "private-cpf" };

  it("confirms an account Pix even without a payer email and counts units, not rows", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { email_visitante: null, user_id: "u1", order_number: 1234, endereco_entrega: delivery });
    const getUserById = vi.fn().mockResolvedValue({ data: { user: { email: delivery.email } } });
    const client = { ...admin, auth: { admin: { getUserById } } };
    await markOrderPaid(client, paid);
    await markOrderPaid(client, paid);
    const messages = invoke.mock.calls.map(([, options]) => options.body);
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatchObject({ type: "order_confirmation", to: delivery.email, data: { itemCount: 2, orderNumber: 1234 } });
    expect(messages[0].data.itemSummary).toContain("2 × Café Teste 500 g");
    expect(messages[0].data.itemSummary).toContain("extra fina");
    expect(messages[1]).toMatchObject({ type: "admin_new_order", to: paid.ownerEmail, data: {
      customerName: delivery.destinatario, customerEmail: delivery.email, customerPhone: delivery.telefone, itemCount: 2,
    } });
    expect(JSON.stringify(messages)).not.toContain(delivery.cpf);
    expect(JSON.stringify(messages[0])).not.toContain(delivery.telefone);
    expect(rows.produtos[0].estoque).toBe(8);
  });

  it("uses the buyer account, never a different gift recipient, for a signed-in purchase", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { user_id: "u1", presente: true, email_visitante: null, endereco_entrega: delivery });
    const auth = { admin: { getUserById: async () => ({ data: { user: { email: "buyer@example.invalid" } } }) } };
    await markOrderPaid({ ...admin, auth }, paid);
    expect(invoke.mock.calls[0][1].body.to).toBe("buyer@example.invalid");
  });

  it("keeps the guest address and sums different lines including a deleted variant", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { email_visitante: " guest@example.invalid ", endereco_entrega: delivery,
      itens_pedido: [{ quantidade: 2 }, { quantidade: 3, variantes: null }] });
    await markOrderPaid(admin, { ...paid, payerEmail: "payer@example.invalid" });
    expect(invoke.mock.calls[0][1].body).toMatchObject({ to: "guest@example.invalid", data: { itemCount: 5 } });
  });

  it("can use the checkout contact when the account service is unavailable", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { user_id: "u1", email_visitante: null, endereco_entrega: delivery });
    const auth = { admin: { getUserById: async () => { throw new Error("offline"); } } };
    await markOrderPaid({ ...admin, auth }, paid);
    expect(invoke.mock.calls[0][1].body.to).toBe(delivery.email);
  });

  it("uses the payer for a legacy order without a valid checkout address", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { email_visitante: " ", endereco_entrega: { email: "broken" } });
    await markOrderPaid(admin, { ...paid, payerEmail: "payer@example.invalid" });
    expect(invoke.mock.calls[0][1].body.to).toBe("payer@example.invalid");
  });

  it("alerts the owner when confirmation fails, without failing the payment", async () => {
    const { admin, rows, invoke } = store("pendente");
    invoke.mockResolvedValueOnce({ data: null, error: new Error("mail failed") });
    expect(await markOrderPaid(admin, paid)).toBe(true);
    expect(invoke.mock.calls[1][1].body.data.confirmationFailed).toBe(true);
    expect(rows.pedidos[0].status).toBe("pago");
  });

  it("does not send a gift confirmation to a recipient if the buyer is unknown", async () => {
    const { admin, rows, invoke } = store("pendente");
    Object.assign(rows.pedidos[0], { email_visitante: null, presente: true, endereco_entrega: delivery });
    await markOrderPaid(admin, paid);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0][1].body).toMatchObject({ type: "admin_new_order", data: { confirmationFailed: true } });
  });
});

it("reads a legacy JSON string without forwarding the whole address", async () => {
  const { admin, rows, invoke } = store("pendente");
  Object.assign(rows.pedidos[0], { email_visitante: null, endereco_entrega: JSON.stringify({
    email: "test@example.invalid", destinatario: "Ana Souza", telefone: "11999990000", cpf: "not-for-email",
  }) });
  await markOrderPaid(admin, paid);
  expect(invoke.mock.calls[0][1].body.to).toBe("test@example.invalid");
  expect(invoke.mock.calls[1][1].body.data.customerName).toBe("Ana Souza");
  expect(JSON.stringify(invoke.mock.calls)).not.toContain("not-for-email");
});
