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
