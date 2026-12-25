import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ShelfCard from "./ShelfCard";
import type { Produto } from "@/hooks/useProdutos";

const coffee = (patch: Partial<Produto>) => ({
  id: "1", nome: "LR Geisha 250 g", slug: "lr-geisha-250g", preco: 89.9, preco_promocional: null, estoque: 10, ativo: true,
  descricao: null, descricao_sensorial: null, notas_sensoriais: null, imagens: [], ...patch,
}) as unknown as Produto;
const show = (patch: Partial<Produto>, mode: "uma_vez" | "todo_mes" = "uma_vez") => render(<MemoryRouter><ShelfCard product={coffee(patch)} mode={mode} /></MemoryRouter>);

describe("ShelfCard", () => {
  it("should describe a coffee with its own text", () => {
    show({ descricao: "Grãos da Mantiqueira, torra clara." });
    expect(screen.getByText("Grãos da Mantiqueira, torra clara.")).toBeInTheDocument();
  });

  it("should say nothing about a coffee that has no text yet", () => {
    show({});
    expect(screen.queryByText(/microlote/i)).not.toBeInTheDocument();
  });

  it("should lead to the club when the customer wants it every month", () => {
    show({}, "todo_mes");
    // WHY without the weight: the club sends 250 g packs, whatever the size sold loose.
    expect(screen.getByRole("link", { name: "Assinar LR Geisha" })).toHaveAttribute("href", expect.stringContaining("/assinatura?plano="));
  });
});
