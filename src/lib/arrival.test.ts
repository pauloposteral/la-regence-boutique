import { describe, expect, it } from "vitest";
import { arrivalText } from "./arrival";

// Friday, 25 December 2026, in Andradina: a holiday.
const CHRISTMAS = new Date("2026-12-25T18:00:00-03:00");

describe("arrivalText", () => {
  it("should add the days to leave the roastery and the longest time of the carrier, in business days", () => {
    // 28, 29 and 30 to leave; 31, then 4 to 7 January (1 January is a holiday).
    expect(arrivalText({ delivery_range: { min: 3, max: 5 }, delivery_time: 5 }, CHRISTMAS)).toBe("Chega até quinta-feira, 07/01");
  });

  it("should use the single time when the carrier gives no range", () => {
    expect(arrivalText({ delivery_range: null, delivery_time: 1 }, CHRISTMAS)).toBe("Chega até quinta-feira, 31/12");
  });

  it.each([[null], [0], [-2], [400]])("should say nothing when the carrier answers %s days", (days) => {
    expect(arrivalText({ delivery_range: null, delivery_time: days as number }, CHRISTMAS)).toBeNull();
  });
});
