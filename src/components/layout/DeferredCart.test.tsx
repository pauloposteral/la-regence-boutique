import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const cart = vi.hoisted(() => ({ isOpen: false, closeCart: vi.fn(), load: vi.fn() }));
vi.mock("@/contexts/CartContext", () => ({ useCart: () => cart }));
vi.mock("@/components/cart/CartDrawer", () => {
  cart.load();
  return { default: () => <button onClick={cart.closeCart}>Fechar carrinho</button> };
});
import DeferredCart from "./DeferredCart";

it("loads the cart only at the first request and keeps it available on reopen", async () => {
  const { rerender } = render(<DeferredCart />);
  expect(cart.load).not.toHaveBeenCalled();
  cart.isOpen = true;
  rerender(<DeferredCart />);
  fireEvent.click(await screen.findByText("Fechar carrinho"));
  expect(cart.closeCart).toHaveBeenCalledOnce();
  cart.isOpen = false;
  rerender(<DeferredCart />);
  cart.isOpen = true;
  rerender(<DeferredCart />);
  expect(await screen.findByText("Fechar carrinho")).toBeVisible();
  expect(cart.load).toHaveBeenCalledOnce();
});
