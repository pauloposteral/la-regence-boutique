import postcss from "postcss";
import tailwindcss from "tailwindcss";
import { describe, expect, it } from "vitest";
import config from "../../tailwind.config";

const compile = async (classes: string) => {
  const { css } = await postcss([tailwindcss({ ...config, content: [{ raw: `<i class="${classes}"></i>` }] })])
    .process("@tailwind utilities;", { from: undefined });
  return css;
};

describe("screens by the height left by the browser", () => {
  it("mid takes the iPhone 12 to 16 in Safari and low takes the iPhone SE", async () => {
    const css = await compile("mid:hidden low:hidden");
    expect(css).toContain("(max-width: 1023px) and (max-height: 720px)");
    expect(css).toContain("(max-width: 1023px) and (max-height: 610px)");
  });

  it("wins over max-lg, which Tailwind prints later", async () => {
    const css = await compile("max-lg:block mid:inline low:hidden");
    expect(css).toMatch(/:root \.mid\\:inline/);
    expect(css).toMatch(/:root \.low\\:hidden/);
    expect(css.indexOf("low\\:hidden")).toBeGreaterThan(css.indexOf("mid\\:inline"));
  });
});
