import { describe, expect, it, vi } from "vitest";
import { isStoreCaller, type AccessClient } from "../../supabase/functions/_shared/callerAccess";

const KEY = "chave-de-servico-de-mentira";
const client = (user: { id: string } | null, admin: unknown = false): AccessClient => ({
  auth: { getUser: vi.fn(async () => ({ data: { user } })) },
  rpc: vi.fn(async () => ({ data: admin })),
});

describe("isStoreCaller", () => {
  it("should accept another function of the store without asking the database", async () => {
    const db = client(null);
    expect(await isStoreCaller(`Bearer ${KEY}`, KEY, db)).toBe(true);
    expect(db.auth.getUser).not.toHaveBeenCalled();
  });

  it("should accept the signed-in admin", async () => {
    expect(await isStoreCaller("Bearer sessao-do-admin", KEY, client({ id: "u1" }, true))).toBe(true);
  });

  it.each([
    ["nobody", null, null],
    ["the public key of the site", "Bearer chave-publica", null],
    ["a signed-in customer", "Bearer sessao-de-cliente", { id: "u2" }],
    ["a header that is not a bearer", KEY, null],
  ])("should refuse %s", async (_who, header, user) => {
    expect(await isStoreCaller(header, KEY, client(user))).toBe(false);
  });

  it("should refuse everyone when the service key is missing", async () => {
    expect(await isStoreCaller("Bearer ", "", client(null))).toBe(false);
  });
});
