import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BASKETS_SHORTCUT, BASKETS_URL, basketsUrl } from "@/lib/basketsShortcut";

describe("basketsUrl", () => {
  it("should lead to the baskets page of the order site when the link has nothing else", () => {
    expect(basketsUrl("", "")).toBe("https://pedir.cafelaregence.com.br/cesta");
  });

  it("should keep the campaign parameters when the link has them", () => {
    expect(basketsUrl("?utm_source=ig&utm_campaign=natal", "")).toBe(
      "https://pedir.cafelaregence.com.br/cesta?utm_source=ig&utm_campaign=natal",
    );
  });

  it("should keep the anchor when the link has one", () => {
    expect(basketsUrl("?a=1", "#natal")).toBe("https://pedir.cafelaregence.com.br/cesta?a=1#natal");
  });
});

describe("BASKETS_SHORTCUT", () => {
  it.each(["/cesta", "/cestas", "/cesta/", "/Cesta", "/CESTAS"])("should match %s", (path) => {
    expect(BASKETS_SHORTCUT.test(path)).toBe(true);
  });

  it.each(["/", "/cestaria", "/cesta/natal", "/cafes", "/minha/cesta"])("should not match %s", (path) => {
    expect(BASKETS_SHORTCUT.test(path)).toBe(false);
  });
});

describe("index.html", () => {
  // WHY: the page leaves before the app loads (a phone on a slow network would wait for the whole
  // bundle otherwise), so the inline script repeats the address and the rule. They must not drift.
  const html = readFileSync("index.html", "utf8");

  it("should leave for the same address before the app loads", () => {
    expect(html).toContain(`location.replace("${BASKETS_URL}" + location.search + location.hash)`);
  });

  it("should use the same rule for the shortcut addresses", () => {
    expect(html).toContain(`${BASKETS_SHORTCUT.toString()}.test(location.pathname)`);
  });

  it("should leave before any stylesheet or script of the app is requested", () => {
    const shortcut = html.indexOf("location.replace(");
    expect(shortcut).toBeGreaterThan(0);
    // The page has no external stylesheet anymore; if one comes back, it has to stay after the shortcut.
    const stylesheet = html.indexOf('rel="stylesheet"');
    if (stylesheet >= 0) expect(shortcut).toBeLessThan(stylesheet);
    expect(shortcut).toBeLessThan(html.indexOf('rel="preload"'));
    expect(shortcut).toBeLessThan(html.indexOf('type="module"'));
  });
});
