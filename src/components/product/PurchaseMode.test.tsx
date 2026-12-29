import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductBuyBox from "./ProductBuyBox";

const cart = vi.hoisted(() => ({ addItem: vi.fn(), openCart: vi.fn() }));
vi.mock("@/contexts/CartContext", () => ({ useCart: () => cart }));
vi.mock("@/components/product/FavoriteButton", () => ({ default: () => null }));

const product = (weight: number) => ({
  id: "p", nome: `LR Caramelo ${weight} g`, slug: "lr-caramelo-250g", preco: 44.9, preco_promocional: null, estoque: 9999, notas_sensoriais: null, categoria: { nome: "Cafés Especiais", slug: "cafes-especiais" },
  variantes: [{ id: "v-graos", moagem: "graos", peso: weight, preco: 44.9, estoque: 9999 }, { id: "v-grossa", moagem: "grossa", peso: weight, preco: 44.9, estoque: 9999 }],
});
const Where = () => {
  const { search, state } = useLocation();
  return <output data-testid="where">{search} {(state as { quickBuy?: { step: number } } | null)?.quickBuy?.step}</output>;
};
const show = (weight = 250) => render(
  <QueryClientProvider client={new QueryClient()}><MemoryRouter><ProductBuyBox product={product(weight) as never} /><Where /></MemoryRouter></QueryClientProvider>,
);

beforeEach(() => vi.clearAllMocks());

describe("buying once or every month", () => {
  it("should start with buying once", () => {
    show();
    expect(screen.getByRole("radio", { name: /Comprar uma vez/ })).toBeChecked();
    fireEvent.click(screen.getAllByRole("button", { name: /No carrinho/ })[0]);
    expect(cart.addItem).toHaveBeenCalledWith(expect.objectContaining({ preco: 44.9, moagem: "graos", quantidade: 1 }));
  });
  it("should open the quick purchase with the grind, weight and the packs already chosen, straight at the address", () => {
    show();
    fireEvent.click(screen.getByRole("radio", { name: /Grossa/ }));
    fireEvent.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprar agora" }));
    expect(screen.getByTestId("where")).toHaveTextContent("?comprar=lr-caramelo-250g&moagem=grossa&peso=250&pacotes=2 1");
    expect(cart.addItem).not.toHaveBeenCalled();
  });
  it("should carry the coffee, the grind and the plan to the club", () => {
    show();
    fireEvent.click(screen.getByRole("radio", { name: /Grossa/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Receber todo mês/ }));
    expect(screen.queryByRole("button", { name: /No carrinho/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /2 pacotes/ })).toHaveAttribute("href", "/assinatura?plano=trimestral&cafe=lr-caramelo-250g&preparo=prensa#planos");
    expect(screen.getByText(/Cobrado todo mês no cartão/)).toBeInTheDocument();
  });
  it("should not offer every month in a size the club does not send", () => {
    show(500);
    expect(screen.queryByRole("radio", { name: /Receber todo mês/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Quer receber todo mês/ })).toHaveAttribute("href", "/assinatura");
  });
});
