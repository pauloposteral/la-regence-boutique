import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDES } from "@/content/guides";
import { renderEmail } from "../../supabase/functions/_shared/emailTemplates";
import { TOKEN, editionLogType, isActive, leaveHeaders, nextRecipients } from "../../supabase/functions/_shared/newsletter";
import { NEWS_EDITIONS, findEdition } from "../../supabase/functions/_shared/newsEditions";
import { seoPage } from "./seoPages";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const token = "7b70f02e-1a2b-4c3d-8e4f-123456789abc";
const person = (email: string) => ({ email });

describe("isActive", () => {
  it.each([[true, null, true], [false, null, false], [true, "2026-12-25", false]])("should answer for confirmed=%s and left=%s", (confirmed, unsubscribed_at, expected) => {
    expect(isActive({ confirmed, unsubscribed_at })).toBe(expected);
  });
});

describe("nextRecipients", () => {
  it("should never write twice to the same address, whatever its case", () => {
    expect(nextRecipients([person("A@x.com"), person("b@x.com")], ["a@x.com"], 25)).toEqual({ batch: [person("b@x.com")], remaining: 0 });
  });

  it("should send a few at a time and tell how many are left", () => {
    const { batch, remaining } = nextRecipients([person("a"), person("b"), person("c")], [], 2);
    expect(batch).toHaveLength(2);
    expect(remaining).toBe(1);
  });
});

describe("leaveHeaders", () => {
  it("should offer the one-touch exit in the news", () => {
    expect(leaveHeaders("newsletter_edition", token, "https://x.supabase.co")).toEqual({
      "List-Unsubscribe": `<https://x.supabase.co/functions/v1/newsletter-unsubscribe?token=${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it.each([["order_confirmation", token], ["newsletter_edition", "teste"], ["newsletter_edition", undefined]])("should not offer it in %s with the token %s", (type, value) => {
    expect(leaveHeaders(type, value, "https://x.supabase.co")).toBeUndefined();
  });
});

describe("e-mails of the news", () => {
  it("should welcome with the coupon and the way out", () => {
    const email = renderEmail("newsletter_welcome", { token })!;
    expect(email.html).toContain("BEMVINDO10");
    expect(email.html).toContain(`/newsletter/sair?token=${token}`);
  });

  it("should refuse an issue that does not exist", () => {
    expect(renderEmail("newsletter_edition", { edition: "1999-01", token })).toBeNull();
    expect(findEdition("toString")).toBeUndefined();
  });

  it.each(NEWS_EDITIONS.map((edition) => edition.slug))("should make the issue %s with a text version, the way out and links that exist", (slug) => {
    const email = renderEmail("newsletter_edition", { edition: slug, token })!;
    expect(email.text).toContain(`/newsletter/sair?token=${token}`);
    expect(email.text).not.toMatch(/<[a-z]|&nbsp;/i);
    const guides = [...email.html.matchAll(/cafelaregence\.com\.br\/blog\/([a-z0-9-]+)/g)].map((match) => match[1]);
    expect(guides.length).toBeGreaterThan(0);
    for (const guide of guides) expect(GUIDES.some((item) => item.slug === guide) || seoPage(`/blog/${guide}`), guide).toBeTruthy();
    expect(email.html).not.toContain("R$");
    expect(editionLogType(slug)).toBe(`newsletter_edition:${slug}`);
  });

  it("should keep the width of the phone when the pictures are blocked", () => {
    const outer = [...renderEmail("order_shipped", { orderId: token, trackingCode: "AN123456789BR" })!.html.matchAll(/<table role="presentation" width="100%"[^>]*style="[^"]*(?:max-width:600px|table-layout:fixed)[^"]*"/g)];
    expect(outer).toHaveLength(2);
    for (const [table] of outer) expect(table).toContain("table-layout:fixed");
  });

  it("should use only pictures that the store has", () => {
    const pages = [renderEmail("newsletter_edition", { edition: NEWS_EDITIONS[0].slug, token }), renderEmail("newsletter_welcome", { token }), renderEmail("order_confirmation", { orderId: token, total: "79,90" }), renderEmail("subscription_confirmed", {})];
    const pictures = pages.flatMap((email) => [...email!.html.matchAll(/https:\/\/cafelaregence\.com\.br(\/images\/[^"')]+)/g)].map((match) => match[1]));
    expect(pictures.length).toBeGreaterThan(4);
    for (const picture of pictures) expect(existsSync(resolve(process.cwd(), `public${picture.split("?")[0]}`)), picture).toBe(true);
  });
});

describe("functions of the news", () => {
  it("should let anyone leave without an account, and only the admin send", () => {
    const config = read("supabase/config.toml");
    expect(config).toMatch(/\[functions\.newsletter-unsubscribe\]\s+verify_jwt = false/);
    expect(config).toMatch(/\[functions\.newsletter-send\]\s+verify_jwt = true/);
    expect(read("supabase/functions/newsletter-send/index.ts")).toContain("isStoreCaller(");
  });

  it("should accept only a real token", () => {
    expect(TOKEN.test(token)).toBe(true);
    expect(TOKEN.test("teste")).toBe(false);
  });
});
