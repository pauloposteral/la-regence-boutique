import { describe, expect, it, vi } from "vitest";
import { readPdvStaff } from "../../supabase/functions/_shared/pdvStaff";

const TENANT = "019c7897-0530-7000-8000-000000000001";
const encode = (value: unknown) => btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const token = (app: Record<string, unknown>) => `Bearer ${encode({ alg: "ES256" })}.${encode({ sub: "u1", email: "p@x.com", app_metadata: app })}.assinatura`;
const database = (value: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(value), { status }));

describe("readPdvStaff", () => {
  it("should accept a manager of La Regence that the LR PDV confirms", async () => {
    expect(await readPdvStaff(token({ tenant_id: TENANT, lr_role: "manager" }), database(true))).toEqual({ id: "u1", email: "p@x.com", role: "manager" });
  });
  it("should refuse a forged token, which the LR PDV does not confirm", async () => {
    expect(await readPdvStaff(token({ tenant_id: TENANT, lr_role: "admin" }), database({ message: "JWSError" }, 401))).toBeNull();
    expect(await readPdvStaff(token({ tenant_id: TENANT, lr_role: "admin" }), database(false))).toBeNull();
  });
  it("should refuse another store without asking", async () => {
    const fetcher = database(true);
    expect(await readPdvStaff(token({ tenant_id: "outra-loja", lr_role: "admin" }), fetcher)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([["cashier"], [undefined]])("should refuse the role %s", async (role) => {
    expect(await readPdvStaff(token({ tenant_id: TENANT, lr_role: role }), database(true))).toBeNull();
  });
  it.each([[null], [""], ["Bearer x"], ["Basic a.b.c"], ["Bearer a.b.c"]])("should refuse %s", async (header) => {
    expect(await readPdvStaff(header, database(true))).toBeNull();
  });
  it("should refuse when the LR PDV is out of reach", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await readPdvStaff(token({ tenant_id: TENANT, lr_role: "admin" }), vi.fn(async () => { throw new Error("down"); }))).toBeNull();
  });
});
