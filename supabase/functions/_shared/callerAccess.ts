/** Who may use a function that only the store itself needs: another function (service key) or the signed-in admin. */
export interface AccessClient {
  auth: { getUser(token: string): PromiseLike<{ data: { user: { id: string } | null } }> };
  rpc(name: "has_role", args: { _user_id: string; _role: "admin" }): PromiseLike<{ data: unknown }>;
}

/** Compares every character, so the time taken says nothing about the secret. */
function sameSecret(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i % Math.max(1, b.length));
  return difference === 0;
}

export async function isStoreCaller(authorization: string | null, serviceKey: string, client: AccessClient): Promise<boolean> {
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token || !serviceKey) return false;
  if (sameSecret(token, serviceKey)) return true;
  const { data } = await client.auth.getUser(token);
  if (!data.user) return false;
  const { data: isAdmin } = await client.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
  return isAdmin === true;
}
