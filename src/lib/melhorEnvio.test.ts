import { describe, expect, it, vi } from "vitest";
import { CarrierError, carrierClient, cartPayload, missingForLabel, quotePayload, weightKg } from "../../supabase/functions/_shared/melhorEnvio";

const to = {
  destinatario: "Maria Silva", email: "maria@exemplo.com", telefone: "11912345678", cpf: "529.982.247-25", cep: "01310-100",
  logradouro: "Avenida Paulista", numero: "1000", complemento: null, bairro: "Bela Vista", cidade: "São Paulo", estado: "SP",
};
const items = [{ name: "LR Caramelo 250 g, em grãos", quantity: 2, unitValue: 44.9, weightKg: 0.25 }];
const parcel = { height: 12, width: 11, length: 16, weight: 0.5 };
const answer = (body: unknown, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

describe("missingForLabel", () => {
  it("should accept a complete recipient", () => expect(missingForLabel(to)).toEqual([]));
  it("should name what the carrier needs", () => {
    expect(missingForLabel({ ...to, cpf: "111.111.111-11", telefone: null, estado: "sp" })).toEqual(["CPF", "celular", "cidade"]);
  });
});

describe("cartPayload", () => {
  it("should declare the contents and insure the full value when there is no invoice", () => {
    const payload = cartPayload({ service: "1", to, items, parcel, reference: "Pedido 1042" });
    expect(payload.service).toBe(1);
    expect(payload.options).toMatchObject({ non_commercial: true, insurance_value: 89.8 });
    expect(payload.options).not.toHaveProperty("invoice");
    expect(payload.to).toMatchObject({ document: "52998224725", postal_code: "01310100", state_abbr: "SP" });
    expect(payload.from).toMatchObject({ company_document: "07717979000162", postal_code: "16901100" });
  });
  it("should send the invoice key when it has 44 digits", () => {
    const options = cartPayload({ service: "2", to, items, parcel, reference: "x", invoiceKey: "3".repeat(44) }).options;
    expect(options).toMatchObject({ invoice: { key: "3".repeat(44) } });
    expect(options).not.toHaveProperty("non_commercial");
  });
});

describe("weights and quote", () => {
  it.each([[250, 0.25], [0.5, 0.5], [null, 0.25], ["500", 0.5]])("should read %s as %s kg", (value, kg) => expect(weightKg(value)).toBe(kg));
  it("should quote the same box the customer paid for", () => {
    expect(quotePayload("01310-100", items).products[0]).toMatchObject({ width: 11, height: 6, length: 16, weight: 0.25, quantity: 2, insurance_value: 89.8 });
  });
});

describe("carrierClient", () => {
  it("should say that nothing was done when the carrier refuses", async () => {
    const call = carrierClient("t", vi.fn(async () => answer({ errors: { "to.document": ["CPF inválido"] } }, 422)));
    await expect(call("POST", "/me/cart", {})).rejects.toMatchObject({ message: "CPF inválido", definite: true });
  });
  it.each([[500], [503]])("should treat %s as unknown", async (status) => {
    const call = carrierClient("t", vi.fn(async () => answer("oops", status)));
    await expect(call("POST", "/me/shipment/checkout", {})).rejects.toMatchObject({ definite: false });
  });
  it("should treat a lost connection as unknown and never leak the token", async () => {
    const call = carrierClient("segredo", vi.fn(async () => { throw new TypeError("network segredo"); }));
    const error = await call("POST", "/me/shipment/checkout", {}).catch((e: CarrierError) => e) as CarrierError;
    expect(error.definite).toBe(false);
    expect(error.message).not.toContain("segredo");
  });
  it("should explain an authorization without the right to buy", async () => {
    const call = carrierClient("t", vi.fn(async () => answer({ message: "Unauthenticated." }, 401)));
    await expect(call("GET", "/me/balance")).rejects.toThrow(/renovar a autorização/);
  });
});
