import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminPedidos from "./AdminPedidos";

const db = vi.hoisted(() => {
  const rows = [
    { id: "abcdef00-1234", order_number: 42, status: "pago", total: 12.6,
      created_at: "2026-11-02T02:59:59.999Z", subtotal: 14,
      endereco_entrega: { destinatario: "José Teste", email: "teste@example.org", cep: "01234567",
        logradouro: "Rua Modelo", numero: "2", bairro: "Centro", cidade: "Exemplo", estado: "SP" },
      itens_pedido: [{ id: "i", produtos: { nome: "Café" }, quantidade: 2, subtotal: 14, variantes: { moagem: "extra_fina" } }] },
    { id: "ffffffff-1234", order_number: 43, status: "pendente", total: 20, created_at: "2026-11-02T03:00:00Z" },
  ];
  const failure = { data: null, error: { message: "Denied" } };
  const error = vi.fn(), success = vi.fn();
  function from(table: string) {
    return { select() { return this; }, eq() { return this; }, is() { return this; }, update() { return this; },
      single: async () => failure, insert: async () => failure,
      order() { return table === "pedidos" ? this : { data: [] }; },
      range: async () => ({ data: rows, count: rows.length, error: null }) };
  }
  return { from, error, success, channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: db }));
vi.mock("sonner", () => ({ toast: db }));

async function show() {
  render(<QueryClientProvider client={new QueryClient()}><AdminPedidos /></QueryClientProvider>);
  await screen.findByText("#42");
}
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe("order desk", () => {
  it("keeps pending orders visible but excludes them from both revenue and average", async () => {
    await show();
    expect(screen.getByText("#43")).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s*12,60/)).toHaveLength(3);
  });
  it("finds the copied code, recipient and address e-mail and respects the store day", async () => {
    await show();
    const input = screen.getByPlaceholderText(/Buscar/);
    for (const value of [" #ABCDEF00 ", "#42", "jose teste", "TESTE@EXAMPLE.ORG"]) {
      fireEvent.change(input, { target: { value } });
      expect(screen.getByText("#42")).toBeInTheDocument();
      expect(screen.queryByText("#43")).not.toBeInTheDocument();
    }
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Data inicial"), { target: { value: "2026-11-02" } });
    expect(screen.queryByText("#42")).not.toBeInTheDocument();
    expect(screen.getByText("#43")).toBeInTheDocument();
  });
  it("shows grind, copies just the address and reports a rejected tracking update", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Ver pedido #42" }));
    expect(await screen.findByText(/Extra fina/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Copiar endereço"));
    expect(writeText).toHaveBeenCalledWith("José Teste\nRua Modelo, 2\nCentro\nExemplo - SP\nCEP 01234-567");
    fireEvent.change(screen.getByLabelText("Código de rastreamento"), { target: { value: "BR000" } });
    fireEvent.click(screen.getByText("Salvar"));
    await waitFor(() => expect(db.error).toHaveBeenCalled());
    expect(db.success).not.toHaveBeenCalledWith("Rastreamento salvo");
  });
});
