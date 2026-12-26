import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { keepQuickOrder } from "@/lib/quickBuy";
import PagamentoErroPage from "./PagamentoErroPage";
import PagamentoSucessoPage from "./PagamentoSucessoPage";

const cart = vi.hoisted(() => ({ clearCart: vi.fn() }));
vi.mock("@/contexts/CartContext", () => ({ useCart: () => cart }));
vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/SEOHead", () => ({ default: () => null }));
vi.mock("@/lib/analytics", () => ({ trackPurchase: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) } }));

const show = (page: React.ReactNode, order: string) => render(<MemoryRouter initialEntries={[`/?pedido=${order}`]}>{page}</MemoryRouter>);

describe("coming back from the payment", () => {
  beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); keepQuickOrder("quick-1", { slug: "lr-mel-500g", grind: "media", packs: 2 }); });

  it("should keep the cart when the order was a quick purchase", () => {
    show(<PagamentoSucessoPage />, "quick-1");
    expect(cart.clearCart).not.toHaveBeenCalled();
  });
  it("should empty the cart when the order came from it", () => {
    show(<PagamentoSucessoPage />, "cart-1");
    expect(cart.clearCart).toHaveBeenCalled();
  });
  it("should try the same purchase again after a payment that did not pass", () => {
    show(<PagamentoErroPage />, "quick-1");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute("href", "/?comprar=lr-mel-500g&moagem=media&pacotes=2");
  });
  it("should go back to the purchase of the cart when the order came from the cart", () => {
    show(<PagamentoErroPage />, "cart-1");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute("href", "/?comprar=carrinho");
  });
});
