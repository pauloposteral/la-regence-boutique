import { describe, expect, it } from "vitest";
import { readReport, storeDay, storePeriod, matchesOrder, salesSummary, shippingLabel } from "./adminOrders";

describe("store reports", () => {
  it("reads the rest of a capped response, including a short last page", async () => {
    const data = [{ id: "1" }, { id: "2" }, { id: "3" }];
    const rows = await readReport(async start => ({ data: data.slice(start, start + 2), count: 3, error: null }));
    expect(rows).toEqual(data);
  });
  it("rejects interrupted and overlapping pages instead of reporting an inaccurate total", async () => {
    await expect(readReport(async () => ({ data: [], count: 3, error: null }))).rejects.toThrow();
    await expect(readReport(async () => ({ data: [{ id: "1" }], count: 2, error: null }))).rejects.toThrow();
    expect(await readReport(async () => ({ data: [], count: 0, error: null }))).toEqual([]);
  });
  it("counts fulfilled sales once, keeping BRL precision and excluding cancelled and open orders", () => {
    const rows = ["pago", "confirmado", "preparando", "torrando", "embalando", "enviado", "saiu_para_entrega", "entregue"]
      .map(status => ({ status, total: "2.35" }));
    expect(salesSummary([...rows, ...["pendente", "cancelado", "reembolsado", "desconhecido"].map(status => ({ status, total: "900" }))]))
      .toEqual({ revenue: 18.8, average: 2.35, count: 8 });
    expect(salesSummary([])).toEqual({ revenue: 0, average: 0, count: 0 });
  });
  it("rounds an average exactly halfway between two cent amounts up", () => {
    const rows = [40.08, 40.08, 40.08, 40.07, 40.07, 40.07].map(total => ({ status: "pago", total }));
    expect(salesSummary(rows).average).toBe(40.08);
  });
  it("keeps a pasted order number or short code unambiguous", () => {
    const order = { order_number: 142, id: "abcd4221-abcdef01", email_visitante: "a42@example.org", endereco_entrega: null };
    expect(matchesOrder(order, "#42")).toBe(false);
    expect(matchesOrder(order, "#142")).toBe(true);
    expect(matchesOrder(order, "ABCD4221")).toBe(true);
    expect(matchesOrder(order, "ABCDEF01")).toBe(false);
  });
  it("does not double-count a boundary or drop the last millisecond of the day", () => {
    expect(storeDay("2026-11-02T02:59:59.999Z")).toBe("2026-11-01");
    expect(storeDay("2026-11-02T03:00:00.000Z")).toBe("2026-11-02");
    expect(storePeriod("2026-12-29", 30)).toEqual({ from: "2026-11-30", to: "2026-12-29", previous: "2026-10-31", length: 30 });
    expect(storePeriod("2024-03-01", 30, "2024-03-01")).toEqual({ from: "2024-03-01", to: "2024-03-01", previous: "2024-02-29", length: 1 });
  });
  it("reads legacy address JSON, preserves leading zeroes and omits personal identifiers", () => {
    const address = JSON.stringify({ destinatario: "Ana", rua: "Rua Modelo", numero: 123, complemento: "Ap. 2", bairro: "Centro",
      cidade: "Cidade", estado: "SP", cep: "01234-567", cpf: "sensitive", email: "a@example.org", telefone: "123" });
    expect(shippingLabel(address)).toBe("Ana\nRua Modelo, 123, Ap. 2\nCentro\nCidade - SP\nCEP 01234-567");
    expect(shippingLabel({ cep: "045" })).toBe("");
    expect(shippingLabel("corrupt")).toBe("");
    expect(matchesOrder({ id: "abc", email_visitante: "Guest@example.org", order_number: 75, endereco_entrega: address }, "GUEST@")).toBe(true);
  });
});
