import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Produto } from "@/hooks/useProdutos";
import BrewPanel from "./BrewPanel";
import ClubPanel from "./ClubPanel";
import HeroFilm from "./HeroFilm";
import OfferTiles from "./OfferTiles";

const state = vi.hoisted(() => ({ data: [] as unknown[], isLoading: false }));
vi.mock("@/hooks/useProdutos", () => ({ useProdutos: () => state }));

const coffee = (patch: Partial<Produto>) => ({
  id: "1", nome: "LR Caramelo 250 g", slug: "lr-caramelo-250g", preco: 44.9, preco_promocional: null, estoque: 10, destaque: true,
  categoria: { nome: "Cafés Especiais", slug: "cafes-especiais" }, notas_sensoriais: null, imagens: [], ...patch,
}) as unknown as Produto;
const show = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  state.isLoading = false;
  state.data = [coffee({}), coffee({ id: "2", nome: "LR Mel 500 g", slug: "lr-mel-500g", preco: 79.9 })];
});

describe("HeroFilm", () => {
  // Paulo, 26/12/2026: the plate "La Regence Roasters" was cut on the phone. It is at the top of the film, so the film hangs from the top.
  it("should hang from the top, where the plate of the roaster is", () => {
    const { container } = show(<HeroFilm />);
    expect(container.querySelector("picture img")).toHaveClass("object-top");
  });
});

describe("OfferTiles", () => {
  it("should sell the coffees and the club side by side, each with its size and price", () => {
    show(<OfferTiles />);
    const [caramelo, mel, club] = screen.getAllByRole("link");
    expect(caramelo).toHaveAttribute("href", "/cafe/lr-caramelo-250g");
    expect(caramelo).toHaveTextContent(/LR Caramelo\s*250 g\s*R\$\s?44,90/);
    expect(mel).toHaveTextContent(/500 g\s*R\$\s?79,90/);
    expect(club).toHaveAttribute("href", "/assinatura");
    expect(club).toHaveTextContent(/todo mês\s*desde R\$\s?59/);
  });

  it("should not offer a coffee that ran out", () => {
    state.data = [coffee({ estoque: 0 })];
    show(<OfferTiles />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("should keep the club on sale while the coffees load", () => {
    state.isLoading = true;
    show(<OfferTiles />);
    expect(screen.getByRole("list")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/assinatura");
  });
});

describe("BrewPanel", () => {
  it("should answer with the grind of the method touched and carry it to the coffee", () => {
    show(<BrewPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Prensa francesa" }));
    expect(screen.getByRole("button", { name: "Prensa francesa" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Moagem grossa")).toBeInTheDocument();
    expect(screen.getAllByRole("link")[0]).toHaveAttribute("href", "/cafe/lr-caramelo-250g?moagem=grossa");
  });
});

describe("ClubPanel", () => {
  it("should price the three plans and open each one already chosen", () => {
    show(<ClubPanel />);
    const plans = within(screen.getByRole("list")).getAllByRole("link");
    expect(plans.map((plan) => plan.getAttribute("href"))).toEqual(["mensal", "trimestral", "semestral"].map((plan) => `/assinatura?plano=${plan}#planos`));
    expect(plans[1]).toHaveAccessibleName(/2 pacotes de 250 g por mês, R\$\s?99,90, nossa sugestão/);
  });
});
