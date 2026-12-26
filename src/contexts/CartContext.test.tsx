import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "./CartContext";

const db = vi.hoisted(() => ({ rows: {} as Record<string, unknown[]>, error: null as { message: string } | null, info: vi.fn(), toastError: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }) },
  from: (table: string) => ({ select: () => ({ in: async () => ({ data: db.rows[table] ?? [], error: db.error }) }) }),
} }));
vi.mock("sonner", () => ({ toast: { info: db.info, error: db.toastError, success: vi.fn() } }));
vi.mock("@/lib/analytics", () => ({ trackAddToCart: vi.fn() }));

const ITEMS = [
  { produtoId: "mel", nome: "LR Mel 500 g", slug: "mel", preco: 79.9, quantidade: 1 },
  { produtoId: "cacau", nome: "LR Cacau", slug: "cacau", preco: 39.9, quantidade: 1 },
];
let check: () => Promise<boolean>;
const Probe = () => {
  const cart = useCart();
  check = cart.validatePricesNow;
  return <ul>{cart.items.map((item) => <li key={item.produtoId}>{item.nome} {item.preco} × {item.quantidade}</li>)}</ul>;
};

describe("cart price check", () => {
  beforeEach(() => {
    localStorage.setItem("laregence_cart", JSON.stringify(ITEMS));
    db.error = null; db.info.mockClear(); db.toastError.mockClear();
  });
  afterEach(cleanup);

  it("should take out what left the store and keep the rest", async () => {
    db.rows = { produtos: [{ id: "mel", preco: 79.9, preco_promocional: null }] };
    render(<CartProvider><Probe /></CartProvider>);
    let changed = false;
    await act(async () => { changed = await check(); });
    expect(changed).toBe(true);
    await waitFor(() => expect(screen.queryByText(/LR Cacau/)).toBeNull());
    expect(screen.getByText(/LR Mel/)).toBeInTheDocument();
    expect(db.info).toHaveBeenCalledWith(expect.stringContaining("LR Cacau"));
  });

  it("should take out what is no longer on sale, even for the team, who still sees it in the catalogue", async () => {
    db.rows = { produtos: [{ id: "mel", preco: 79.9, preco_promocional: null, ativo: true, estoque: 9999 }, { id: "cacau", preco: 39.9, preco_promocional: null, ativo: false, estoque: 9999 }] };
    render(<CartProvider><Probe /></CartProvider>);
    await waitFor(() => expect(screen.queryByText(/LR Cacau/)).toBeNull());
    expect(screen.getByText(/LR Mel/)).toBeInTheDocument();
  });

  it("should bring the quantity down to what is in stock", async () => {
    localStorage.setItem("laregence_cart", JSON.stringify([{ ...ITEMS[0], quantidade: 99 }]));
    db.rows = { produtos: [{ id: "mel", preco: 79.9, preco_promocional: null, ativo: true, estoque: 6 }] };
    render(<CartProvider><Probe /></CartProvider>);
    await waitFor(() => expect(screen.getByText(/LR Mel/)).toHaveTextContent("× 6"));
  });

  it("should not empty the cart when the store cannot be reached", async () => {
    db.rows = {}; db.error = { message: "offline" };
    render(<CartProvider><Probe /></CartProvider>);
    await act(async () => { await check().catch(() => undefined); });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(db.toastError).toHaveBeenCalled();
  });
});
