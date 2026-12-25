import { describe, expect, it } from "vitest";
import { orderIdRange } from "../../supabase/functions/_shared/orderCode";

describe("orderIdRange", () => {
  it("should cover every id that starts with the code of the e-mail", () => {
    expect(orderIdRange("#7B70F02E")).toEqual({
      first: "7b70f02e-0000-0000-0000-000000000000",
      last: "7b70f02e-ffff-ffff-ffff-ffffffffffff",
    });
  });

  it("should match a single id when the whole id is typed", () => {
    const id = "7b70f02e-1a2b-4c3d-8e4f-123456789abc";
    expect(orderIdRange(id)).toEqual({ first: id, last: id });
  });

  it.each(["1002", "7b70f0", "zzzzzzzz", "", "7b70f02e'; drop"])("should refuse %j", (code) => {
    expect(orderIdRange(code)).toBeNull();
  });
});
