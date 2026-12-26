import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminPrecos from "./AdminPrecos";

vi.mock("@/integrations/supabase/client", () => {
  const answer = { data: [{ nome: "LR Caramelo 250 g", preco: 44.9, preco_promocional: null, peso_padrao: 250 }], error: null };
  return { supabase: { from: () => ({ select: () => ({ eq: () => ({ gt: () => ({ order: async () => answer }) }) }) }) } };
});

const open = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AdminPrecos /></QueryClientProvider>);
const line = async (name: string) => (await within(screen.getByRole("table", { name: "O que sobra hoje" })).findByRole("row", { name: new RegExp(`^${name}`) })).textContent?.replace(/\u00a0/g, " ");

describe("AdminPrecos", () => {
  beforeEach(() => localStorage.clear());

  it("should show what is left of each coffee and of each plan", async () => {
    open();
    expect(await line("LR Caramelo")).toContain("R$ 16,50 (37%)");
    expect(await line("Clube, 3 pacotes")).toContain("R$ 129,90");
  });

  it("should recalculate and remember when the bag changes", async () => {
    const view = open();
    fireEvent.change(screen.getByLabelText("Saca de 60 kg, café verde"), { target: { value: "3.200,00" } });
    expect(await line("LR Caramelo")).toContain("R$ 20,69");
    view.unmount();
    open();
    expect(await line("LR Caramelo")).toContain("R$ 20,69");
  });

  it("should keep the last good numbers when a cost does not make sense", async () => {
    open();
    fireEvent.change(screen.getByLabelText("Imposto sobre a venda"), { target: { value: "90" } });
    expect(screen.getByRole("alert")).toHaveTextContent("menor que 40%");
    expect(await line("LR Caramelo")).toContain("R$ 16,50 (37%)");
  });
});
