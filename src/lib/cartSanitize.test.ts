import { describe, it, expect } from "vitest";
import { mergeCarts, sanitizeCartItems, formatItemCount } from "./cartSanitize";

const item = (q: number) => ({ produtoId: "p1", preco: 50, quantidade: q });

describe("cart sanitize", () => {
  it("repeated login merges never multiply quantity", () => {
    let cart = [item(2)];
    for (let i = 0; i < 20; i++) cart = mergeCarts(cart, cart);
    expect(cart[0].quantidade).toBe(2);
  });
  it("decimal/huge quantities become integers capped at 99", () => {
    expect(sanitizeCartItems([item(7.5707913399e12)])[0].quantidade).toBe(99);
    expect(sanitizeCartItems([item(2.7)])[0].quantidade).toBe(2);
  });
  it("drops zero, NaN and invalid price items", () => {
    expect(sanitizeCartItems([item(0), item(NaN), { produtoId: "x", preco: NaN, quantidade: 1 }])).toEqual([]);
  });
  it("badge shows 99+ above limit", () => {
    expect(formatItemCount(150)).toBe("99+");
    expect(formatItemCount(3)).toBe("3");
  });
});
