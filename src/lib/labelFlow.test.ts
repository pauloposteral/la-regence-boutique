import { beforeEach, describe, expect, it, vi } from "vitest";
import { buyLabel, checkLabel, type LabelPatch, type LabelRecord, type LabelStore } from "../../supabase/functions/_shared/labelFlow";
import { CarrierError, type CarrierCall } from "../../supabase/functions/_shared/melhorEnvio";

const blank: LabelRecord = { id: "e1", status: "comprando", me_order_id: null, servico: "1", custo: null, etiqueta_url: null, codigo_rastreio: null, erro: null, updated_at: "" };

/** One row, like the table: a parcel that is taken cannot be claimed again. */
function memoryStore(start?: Partial<LabelRecord>) {
  let row: LabelRecord | null = start ? { ...blank, ...start } : null;
  const store: LabelStore = {
    claim: async () => {
      if (row && row.status !== "falhou") return { free: false, record: row };
      row = { ...blank };
      return { free: true, record: row };
    },
    save: async (_id: string, patch: LabelPatch) => { row = { ...(row as LabelRecord), ...patch }; return row; },
  };
  return { store, row: () => row as LabelRecord };
}

let paid: number;
let failures: Record<string, unknown>;
let price: number;
const call = vi.fn(async (method: string, path: string) => {
  const key = `${method} ${path}`;
  if (failures[key]) throw failures[key];
  if (key === "POST /me/cart") return { id: "me-1", price };
  if (key === "POST /me/shipment/checkout") { paid += 1; return {}; }
  if (key === "POST /me/shipment/print") return { url: "https://melhorenvio.com.br/imprimir/abc" };
  if (key === "POST /me/shipment/tracking") return { "me-1": { tracking: "AN123456789BR" } };
  if (key === "GET /me/orders/me-1") return { paid_at: paid > 0 ? "2026-12-26 09:00:00" : null };
  return {};
}) as unknown as CarrierCall & ReturnType<typeof vi.fn>;
const input = { service: "1", payload: {}, expectedPrice: 15.64 };

beforeEach(() => { paid = 0; failures = {}; price = 15.64; vi.clearAllMocks(); vi.spyOn(console, "warn").mockImplementation(() => {}); });

describe("buyLabel", () => {
  it("should pay once and return the link and the tracking code", async () => {
    const { store } = memoryStore();
    expect(await buyLabel(call, store, input)).toMatchObject({ status: "gerada", custo: 15.64, etiqueta_url: "https://melhorenvio.com.br/imprimir/abc", codigo_rastreio: "AN123456789BR" });
    expect(paid).toBe(1);
  });
  it("should not pay again on the second click", async () => {
    const { store } = memoryStore();
    await buyLabel(call, store, input);
    await expect(buyLabel(call, store, input)).rejects.toThrow(/já tem etiqueta/);
    expect(paid).toBe(1);
  });
  it("should not pay more than the person confirmed", async () => {
    price = 22;
    const { store, row } = memoryStore();
    await expect(buyLabel(call, store, input)).rejects.toThrow(/preço mudou/);
    expect(paid).toBe(0);
    expect(row().status).toBe("falhou");
    expect(call).toHaveBeenCalledWith("DELETE", "/me/cart/me-1");
  });
  it("should free the parcel when the balance is not enough", async () => {
    failures["POST /me/shipment/checkout"] = new CarrierError("Saldo insuficiente.", 422, true);
    const { store, row } = memoryStore();
    await expect(buyLabel(call, store, input)).rejects.toThrow(/Saldo insuficiente.*Nada foi pago/);
    expect(row().status).toBe("falhou");
  });
  it("should ask to check, and never retry, when the payment has no answer", async () => {
    failures["POST /me/shipment/checkout"] = new CarrierError("O Melhor Envio não respondeu.", 0, false);
    const { store } = memoryStore();
    expect((await buyLabel(call, store, input)).status).toBe("conferir");
    await expect(buyLabel(call, store, input)).rejects.toThrow(/já tem etiqueta/);
  });
  it("should keep a paid label when the print fails", async () => {
    failures["POST /me/shipment/print"] = new CarrierError("Fora do ar.", 503, false);
    const { store } = memoryStore();
    expect(await buyLabel(call, store, input)).toMatchObject({ status: "paga", erro: "Fora do ar." });
    expect(paid).toBe(1);
  });
});

describe("checkLabel", () => {
  it("should finish a label that was paid without an answer", async () => {
    paid = 1;
    const { store, row } = memoryStore({ status: "conferir", me_order_id: "me-1" });
    expect((await checkLabel(call, store, row())).status).toBe("gerada");
    expect(paid).toBe(1);
  });
  it("should free the parcel when it was not paid", async () => {
    const { store, row } = memoryStore({ status: "conferir", me_order_id: "me-1" });
    expect((await checkLabel(call, store, row())).status).toBe("falhou");
    expect(paid).toBe(0);
  });
  it("should only fetch the tracking code when the label already exists", async () => {
    const { store, row } = memoryStore({ status: "gerada", me_order_id: "me-1", etiqueta_url: "https://x/y" });
    expect((await checkLabel(call, store, row())).codigo_rastreio).toBe("AN123456789BR");
    expect(call).not.toHaveBeenCalledWith("POST", "/me/shipment/generate", expect.anything());
  });
});
