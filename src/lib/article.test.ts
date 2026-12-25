import { describe, expect, it } from "vitest";
import { articleBlocks, textRuns } from "./article";

describe("articleBlocks", () => {
  it("should read titles, paragraphs and lists of the admin editor", () => {
    const text = "## Um grão\n\nO método não muda\no café.\n\n### Guia\n- **Espresso:** fina\n- Prensa: grossa\n\nFim.";
    expect(articleBlocks(text)).toEqual([
      { type: "heading", level: 2, text: "Um grão" },
      { type: "paragraph", text: "O método não muda o café." },
      { type: "heading", level: 3, text: "Guia" },
      { type: "list", items: ["**Espresso:** fina", "Prensa: grossa"] },
      { type: "paragraph", text: "Fim." },
    ]);
  });

  it("should drop the tags of an old article and keep its words", () => {
    expect(articleBlocks('<p>Café <img src=x onerror="alert(1)"> bom</p>')).toEqual([{ type: "paragraph", text: "Café   bom" }]);
  });
});

describe("tables and steps of an article", () => {
  it("should read a table with or without the line of dashes", () => {
    const table = { type: "table", head: ["Torra", "Cor"], rows: [["Clara", "Castanho"], ["Escura", "Preta"]] };
    expect(articleBlocks("| Torra | Cor |\n| Clara | Castanho |\n| Escura | Preta |")).toEqual([table]);
    expect(articleBlocks("| Torra | Cor |\n|---|:--|\n| Clara | Castanho |\n| Escura | Preta |")).toEqual([table]);
  });

  it("should keep the first cell empty when the table compares columns", () => {
    expect(articleBlocks("| | Arábica |\n| Sabor | Doce |")).toEqual([{ type: "table", head: ["", "Arábica"], rows: [["Sabor", "Doce"]] }]);
  });

  it("should turn a list of names and meanings into a table", () => {
    expect(articleBlocks("- **Espresso:** fina\n- **Coador:** média\n- **Prensa**: grossa")).toEqual([
      { type: "table", head: null, rows: [["Espresso", "Fina"], ["Coador", "Média"], ["Prensa", "Grossa"]] },
    ]);
  });

  it("should keep a number and its unit on the same line", () => {
    expect(articleBlocks("| Água | Café |\n| 1 litro | 100 g |")).toEqual([{ type: "table", head: ["Água", "Café"], rows: [["1\u00a0litro", "100\u00a0g"]] }]);
  });

  it("should keep the order of the steps", () => {
    expect(articleBlocks("1. Moa\n2. Passe\n\nFim")).toEqual([{ type: "steps", items: ["Moa", "Passe"] }, { type: "paragraph", text: "Fim" }]);
  });

  it("should write the name of the house without the accent", () => {
    expect(articleBlocks("Na La Régence, cada café")).toEqual([{ type: "paragraph", text: "Na La Regence, cada café" }]);
  });
});

describe("textRuns", () => {
  it("should separate bold and italic from the rest", () => {
    expect(textRuns("**Natural:** fruto *seco* inteiro")).toEqual([
      { text: "Natural:", mark: "bold" }, { text: " fruto " }, { text: "seco", mark: "italic" }, { text: " inteiro" },
    ]);
  });

  it("should leave a lone asterisk alone", () => {
    expect(textRuns("5 * 3")).toEqual([{ text: "5 * 3" }]);
  });
});
