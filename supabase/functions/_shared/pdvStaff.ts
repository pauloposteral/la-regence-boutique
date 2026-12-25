/**
 * Who may see and dispatch the orders of the store from the LR PDV: an administrator or a manager of La Regence,
 * with the session of the LR PDV itself. The LR PDV checks the token; no password or key is shared between the two.
 */
const PDV_URL = "https://zcavejygmvvfyumwosio.supabase.co";
// WHY in the code: it is the publishable key, made to be public. It opens nothing without a session.
const PDV_PUBLISHABLE_KEY = "sb_publishable_T5N_y0GQa2noPbvch_ri3g_qpLkzReC";
/** WHY: the LR PDV serves other stores too. A manager of another one must never read these customers. */
const LA_REGENCE_TENANT = "019c7897-0530-7000-8000-000000000001";
const TIMEOUT_MS = 8_000;

export interface PdvStaff { id: string; email: string; role: "admin" | "manager" }

function claimsOf(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "=")), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return claims && typeof claims === "object" ? claims : null;
  } catch { return null; }
}

/** The person behind the request, or null. Any doubt (network, answer, tenant, role) is a null. */
export async function readPdvStaff(authorization: string | null, fetcher: typeof fetch = fetch): Promise<PdvStaff | null> {
  const token = authorization?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/)?.[1];
  if (!token) return null;
  const claims = claimsOf(token);
  const app = claims?.app_metadata as { tenant_id?: unknown; lr_role?: unknown } | undefined;
  if (!claims || typeof claims.sub !== "string" || app?.tenant_id !== LA_REGENCE_TENANT) return null;
  if (app.lr_role !== "admin" && app.lr_role !== "manager") return null;
  try {
    // The database of the LR PDV verifies signature, live session, membership and role. The claims above are only trusted after this.
    const answer = await fetcher(`${PDV_URL}/rest/v1/rpc/can_access_current_tenant`, {
      method: "POST",
      headers: { apikey: PDV_PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!answer.ok || (await answer.json()) !== true) return null;
  } catch (error) {
    console.error("[pdv-loja] LR PDV não respondeu à conferência de acesso", error instanceof Error ? error.message : error);
    return null;
  }
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "", role: app.lr_role };
}
