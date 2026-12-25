import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TiaoGuide from "./TiaoGuide";

const cart = vi.hoisted(() => ({ addItem: vi.fn(), openCart: vi.fn(), isOpen: false }));
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/contexts/CartContext", () => ({ useCart: () => cart }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useProdutos", () => {
  const coffee = {
    id: "p2", nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: 44.9, preco_promocional: null, estoque: 9999, imagens: [], categoria: { slug: "cafes-especiais", nome: "Cafés" },
    variantes: [{ id: "v-media", moagem: "media", peso: 250, preco: 44.9, estoque: 9999 }],
  };
  return { useProdutos: () => ({ data: [coffee] }), useProdutoBySlug: (slug: string) => ({ data: slug === coffee.slug ? coffee : undefined }) };
});

const ask = async (text: string) => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><TiaoGuide /></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Pedir ajuda ao Tião" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Mensagem para o Tião" }), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
};

beforeEach(() => { vi.clearAllMocks(); vi.spyOn(console, "error").mockImplementation(() => {}); });

describe("conversation with the Tião", () => {
  it("should put in the cart the coffee he shows, at the price of the catalogue, only when the customer taps", async () => {
    invoke.mockResolvedValue({ data: { texto: "Para coador eu iria de Caramelo.", cartoes: [{ tipo: "cafe", slug: "lr-caramelo-250g", moagem: "media" }] }, error: null });
    await ask("café para coador");
    expect(await screen.findByText("Para coador eu iria de Caramelo.")).toBeInTheDocument();
    expect(cart.addItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Colocar no carrinho/ }));
    expect(cart.addItem).toHaveBeenCalledWith(expect.objectContaining({ varianteId: "v-media", preco: 44.9, quantidade: 1 }));
    expect(cart.openCart).toHaveBeenCalled();
  });
  it("should ignore a coffee that is not on sale", async () => {
    invoke.mockResolvedValue({ data: { texto: "Olha este.", cartoes: [{ tipo: "cafe", slug: "lr-geisha-250g", moagem: null }] }, error: null });
    await ask("tem geisha?");
    await screen.findByText("Olha este.");
    expect(screen.queryByRole("button", { name: /Colocar no carrinho/ })).not.toBeInTheDocument();
  });
  it("should hand over to the team when he has no signal", async () => {
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error("503"), { context: { status: 503 } }) });
    await ask("oi");
    expect(await screen.findByText(/Estou sem sinal agora/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Falar com a equipe/ })).toHaveAttribute("href", expect.stringContaining("wa.me"));
    fireEvent.click(screen.getByRole("button", { name: /Voltar ao começo/ }));
    expect(screen.getByRole("button", { name: /Me ajuda a escolher/ })).toBeInTheDocument();
  });
  it("should send the conversation so far", async () => {
    invoke.mockResolvedValue({ data: { texto: "Qual o seu CEP?", cartoes: [] }, error: null });
    await ask("quanto é o frete?");
    await screen.findByText("Qual o seu CEP?");
    fireEvent.change(screen.getByRole("textbox", { name: "Mensagem para o Tião" }), { target: { value: "01310-100" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(invoke.mock.calls[1][1].body.messages.map((m: { role: string }) => m.role)).toEqual(["user", "assistant", "user"]);
  });
});
