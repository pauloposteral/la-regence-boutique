import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ShippingCalculator from "./ShippingCalculator";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

const quote = (price: number) => ({ data: { options: [{ id: 1, name: "PAC", company: "Correios", price, free: price === 0, delivery_time: 6, delivery_range: { min: 4, max: 6 } }] }, error: null });
const calculator = (quantidade: number) => <ShippingCalculator produtoId="p" varianteId="v" quantidade={quantidade} precoUnitario={44.9} />;
const askFor = (cep: string) => {
  fireEvent.change(screen.getByLabelText("CEP para calcular o frete"), { target: { value: cep } });
  fireEvent.click(screen.getByRole("button", { name: "Calcular" }));
};

beforeEach(() => { sessionStorage.clear(); invoke.mockReset().mockResolvedValue(quote(15.64)); });

describe("ShippingCalculator", () => {
  it("should say the day the coffee arrives", async () => {
    render(calculator(1));
    askFor("01310-100");
    expect(await screen.findByText(/^Chega até .+, \d{2}\/\d{2}$/)).toBeInTheDocument();
    expect(screen.getByText("R$ 15,64")).toBeInTheDocument();
  });

  it("should quote again when the number of packs changes", async () => {
    const { rerender } = render(calculator(1));
    askFor("01310-100");
    await screen.findByText("R$ 15,64");
    invoke.mockResolvedValue(quote(0));
    rerender(calculator(3));
    expect(await screen.findByText("Grátis")).toBeInTheDocument();
    expect(invoke).toHaveBeenLastCalledWith("calcular-frete", { body: expect.objectContaining({ cep_destino: "01310100", estado: "SP", items: [{ produtoId: "p", varianteId: "v", quantidade: 3 }] }) });
  });

  it("should not ask for the CEP twice in the same visit", async () => {
    sessionStorage.setItem("lr-cep", "16901100");
    render(calculator(1));
    expect(screen.getByLabelText("CEP para calcular o frete")).toHaveValue("16901-100");
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
  });

  it("should explain a short CEP without calling the carriers", () => {
    render(calculator(1));
    askFor("0131");
    expect(screen.getByRole("alert")).toHaveTextContent("O CEP tem 8 números.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it.each([[422, "Esse CEP não existe. Confira os números."], [502, "Não deu para calcular agora. Tente de novo."]])("should explain the refusal %i of the carriers", async (status, text) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error("recusou"), { context: { status } }) });
    render(calculator(1));
    askFor("40020-000");
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });
});
