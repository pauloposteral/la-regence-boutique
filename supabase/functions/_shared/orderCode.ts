/** Shortest piece of an order id accepted as its code. The e-mails and the thank-you page show eight characters. */
const CODE_LENGTH = 8;
const EMPTY_ID = "00000000000000000000000000000000";

const toUuid = (hex: string) => hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

/**
 * First and last possible order id that begin with the code the customer typed, or null when it is not one.
 * WHY a range: `id` is a uuid, and Postgres refuses `ilike` on it, so searching by prefix always failed.
 */
export function orderIdRange(code: string): { first: string; last: string } | null {
  const hex = code.trim().replace(/^#/, "").replace(/-/g, "").toLowerCase();
  if (hex.length < CODE_LENGTH || hex.length > EMPTY_ID.length || !/^[0-9a-f]+$/.test(hex)) return null;
  return { first: toUuid(hex.padEnd(EMPTY_ID.length, "0")), last: toUuid(hex.padEnd(EMPTY_ID.length, "f")) };
}
