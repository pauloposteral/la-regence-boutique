import { describe, expect, it } from "vitest";
import { Refusal, couponRow, diff, doubts, findRow, noticeRow, readPatch, undoPatch, variantsToFollow, type Row } from "../../supabase/functions/_shared/ownerStore";

const caramelo: Row = { id: "p1", nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: "44.90", preco_promocional: null, ativo: true, estoque: 9999, peso_padrao: 250, notas_sensoriais: null, descricao: "Microlote" };
const mel: Row = { id: "p2", nome: "LR Mel 500 g", slug: "lr-mel-500g", preco: "79.90", preco_promocional: null, ativo: true, estoque: 9999, peso_padrao: 500 };
const rows = [caramelo, mel];
const refusal = (run: () => unknown) => { try { run(); } catch (error) { if (error instanceof Refusal) return error; throw error; } throw new Error("não recusou"); };

describe("findRow", () => {
  it.each([["caramelo", "p1"], ["LR Mel", "p2"], ["lr-mel-500g", "p2"], ["Café?? mel", ""], ["LR", ""]])("should find by the words he said: %s", (said, id) => {
    if (id) expect(findRow("produto", rows, said).id).toBe(id);
    else expect(refusal(() => findRow("produto", rows, said)).message).toMatch(/Não achei|Qual deles/);
  });
  it("should ask which one when two match, never guess", () => expect(refusal(() => findRow("produto", rows, "LR")).kind).toBe("qual"));
});

describe("readPatch", () => {
  it("should read only the listed fields", () => expect(readPatch("produto", { preco: 49.9, a_venda: false, notas: [" mel ", "caramelo"] })).toEqual({ preco: 49.9, ativo: false, notas_sensoriais: ["mel", "caramelo"] }));
  it.each([
    [{ slug: "x" }], [{ preco: "49,90" }], [{ preco: 0 }], [{ preco: Number.NaN }], [{ estoque: 1.5 }], [{ notas: ["a", ""] }], [{ descricao: "" }], [{ __proto__x: 1 }], [{ constructor: 1 }], [{}],
  ])("should refuse %o whole", (fields) => expect(refusal(() => readPatch("produto", fields))).toBeInstanceOf(Refusal));
  it("should only open pages of the store in a notice", () => {
    expect(readPatch("aviso", { link: "/cafes" })).toEqual({ link: "/cafes" });
    for (const link of ["https://golpe.com", "//golpe.com", "javascript:alert(1)"]) expect(refusal(() => readPatch("aviso", { link })).message).toContain("não serve");
  });
});

describe("diff", () => {
  it("should say the before and the after, and leave out what is already so", () => {
    const change = diff("produto", caramelo, { preco: 49.9, ativo: true });
    expect(change).toEqual({ before: { preco: "44.90" }, after: { preco: 49.9 }, lines: ["preço: de R$ 44,90 para R$ 49,90"] });
  });
  it("should be empty when nothing changes", () => expect(diff("produto", caramelo, { preco: 44.9 }).lines).toEqual([]));
});

describe("doubts", () => {
  it("should let an ordinary change go", () => expect(doubts(caramelo, { preco: 49.9 })).toEqual([]));
  it("should stop a slip of the finger", () => expect(doubts(caramelo, { preco: 449 })[0]).toContain("mais de 50%"));
  it("should warn when the store loses money", () => expect(doubts(caramelo, { preco: 23 })[0]).toContain("perde"));
  it("should refuse an offer above the price", () => expect(refusal(() => doubts(caramelo, { preco_promocional: 50 })).message).toContain("menor que o preço"));
});

describe("undoPatch", () => {
  const record = { before: { preco: "44.90" }, after: { preco: 49.9 } };
  it("should give back what was there", () => expect(undoPatch("produto", { ...caramelo, preco: "49.90" }, record)).toEqual({ preco: "44.90" }));
  it("should not touch what changed again after", () => expect(refusal(() => undoPatch("produto", { ...caramelo, preco: "52.90" }, record)).kind).toBe("mudou"));
});

describe("variants, coupon and notice", () => {
  it("should follow only the variants with the price of the coffee", () => expect(variantsToFollow([{ id: "a", preco: "44.90" }, { id: "b", preco: 60 }], "44.90")).toEqual(["a"]));
  it("should make a coupon with an end", () => expect(couponRow({ codigo: "natal15", percentual: 15, valido_ate: "2026-12-31" })).toEqual({ codigo: "NATAL15", tipo: "desconto", desconto_percentual: 15, valor_minimo: null, usos_restantes: null, valido_ate: "2026-12-31T23:59:59-03:00", ativo: true }));
  it.each([[{ codigo: "a b", percentual: 10 }], [{ codigo: "TUDO", percentual: 90 }]])("should refuse the coupon %o", (coupon) => expect(refusal(() => couponRow(coupon))).toBeInstanceOf(Refusal));
  it("should ask for the page of a notice", () => expect(refusal(() => noticeRow({ titulo: "Café novo" })).message).toContain("/cafes"));
});
