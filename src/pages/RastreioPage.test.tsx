import { act, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RastreioPage from "./RastreioPage";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/components/HelpPage", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/PersonPhoto", () => ({ default: () => null }));

const reply = {
  data: {
    pedido: { numero: "#1001", status: "pago", criadoEm: "2026-01-01T12:00:00Z", codigoRastreamento: null },
    historico: [],
  },
  error: null,
};

const Query = () => <output>{useLocation().search}</output>;
const show = (url = "/rastreio?pedido=7B70F02E&origem=email") => render(
  <MemoryRouter initialEntries={[url]}>
    <Link to="/rastreio?pedido=1234">Próximo pedido</Link>
    <Query />
    <RastreioPage />
  </MemoryRouter>,
);
const order = () => screen.getByLabelText("Código do pedido");
const email = () => screen.getByLabelText("E-mail da compra");
const submit = () => {
  fireEvent.change(email(), { target: { value: "cliente@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Rastrear" }));
};

describe("public order tracking", () => {
  beforeEach(() => { invoke.mockReset().mockResolvedValue(reply); });

  it("uses the emailed code only when the customer submits and clears it on reset", async () => {
    show();
    expect(order()).toHaveValue("7B70F02E");
    expect(invoke).not.toHaveBeenCalled();
    submit();
    expect(await screen.findByText("Pedido 1001")).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledWith("order-track", { body: { pedido: "7B70F02E", email: "cliente@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Procurar outro pedido" }));
    expect(order()).toHaveValue("");
    expect(email()).toHaveValue("");
    expect(screen.getByText("?origem=email")).toBeInTheDocument();
  });

  it("clears a previous result when only the order in the URL changes", async () => {
    show();
    submit();
    await screen.findByText("Pedido 1001");
    fireEvent.click(screen.getByText("Próximo pedido"));
    expect(screen.queryByText("Pedido 1001")).not.toBeInTheDocument();
    expect(order()).toHaveValue("1234");
    expect(email()).toHaveValue("");
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("ignores a late response to the previous order", async () => {
    let resolve!: (value: typeof reply) => void;
    const pending = new Promise<typeof reply>((done) => { resolve = done; });
    invoke.mockReturnValueOnce(pending);
    show();
    submit();
    expect(order()).toBeDisabled();
    expect(email()).toBeDisabled();
    fireEvent.click(screen.getByText("Próximo pedido"));
    await act(async () => { resolve(reply); await pending; });
    expect(screen.queryByText("Pedido 1001")).not.toBeInTheDocument();
    expect(order()).toHaveValue("1234");
    expect(email()).toBeEnabled();
    expect(email()).toHaveValue("");
  });

  it("clears a manually entered order without a query parameter", async () => {
    show("/rastreio");
    fireEvent.change(order(), { target: { value: "1001" } });
    submit();
    fireEvent.click(await screen.findByRole("button", { name: "Procurar outro pedido" }));
    expect(order()).toHaveValue("");
    expect(email()).toHaveValue("");
  });
});
