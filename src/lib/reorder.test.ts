import { describe, expect, it } from "vitest";
import { reorder, type OrderedLine } from "./reorder";

const line = (patch: Partial<OrderedLine> = {}): OrderedLine => ({
  produto_id: "p1",
  quantidade: 2,
  produtos: { nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: 44.9, preco_promocional: null, estoque: 100, ativo: true, produto_imagens: [] },
  variantes: { id: "v1", moagem: "media", peso: 250, preco: 44.9, estoque: 100 },
  ...patch,
});

describe("reorder", () => {
  it("should use today's price and keep the grind of the old order", () => {
    const { items, missing } = reorder([line()]);
    expect(missing).toEqual([]);
    expect(items[0]).toMatchObject({ produtoId: "p1", varianteId: "v1", moagem: "media", peso: 250, preco: 44.9, quantidade: 2 });
  });

  it("should never ask for more than the stock", () => {
    expect(reorder([line({ quantidade: 9, variantes: { id: "v1", moagem: "media", peso: 250, preco: 44.9, estoque: 3 } })]).items[0].quantidade).toBe(3);
  });

  it("should report what is no longer sold", () => {
    const retired = line({ produtos: { ...line().produtos!, nome: "LR Cacau", ativo: false } });
    expect(reorder([retired, line({ produtos: null, variantes: null })])).toEqual({ items: [], missing: ["LR Cacau", "Produto"] });
  });
});
