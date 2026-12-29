import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "./CartContext";

const db = vi.hoisted(() => ({ subscribe: vi.fn(), read: vi.fn(), write: vi.fn(), session: vi.fn(), rows: {} as Record<string, unknown[]>, error: null as { message: string } | null, info: vi.fn(), toastError: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: db.session() ?? null } }), getUser: async () => ({ data: { user: null } }), onAuthStateChange: (listener: unknown) => { db.subscribe(listener); return { data: { subscription: { unsubscribe: () => {} } } }; } },
  from: (table: string) => ({ upsert: db.write, select: () => ({ eq: () => ({ maybeSingle: db.read }), in: async () => ({ data: db.rows[table] ?? [], error: db.error }) }) }),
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

describe("cart with unavailable browser storage", () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("should still open, add and clear when the browser blocks storage access", async () => {
    db.error = null;
    db.rows = { produtos: [{ id: "mel", preco: 79.9, preco_promocional: null, estoque: 6 }] };
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    expect(result.current.items).toEqual([]);
    await act(async () => { result.current.addItem(ITEMS[0]); });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.subtotal).toBe(79.9);
    act(() => result.current.clearCart());
    expect(result.current.items).toEqual([]);
  });

  it("should keep a saved cart usable when the browser runs out of space", async () => {
    db.error = null;
    db.rows = { produtos: [{ id: "mel", preco: 79.9, preco_promocional: null, estoque: 6 }] };
    localStorage.setItem("laregence_cart", JSON.stringify([ITEMS[0]]));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { result.current.updateQuantity("mel", undefined, 2); });
    expect(result.current.subtotal).toBe(159.8);
    act(() => result.current.clearCart());
    expect(localStorage.getItem("laregence_cart")).toBeNull();
  });
});

describe("account cart synchronization", () => {
  beforeEach(() => {
    localStorage.removeItem("laregence_cart");
    db.rows = { produtos: [{ id: "mel", preco: 79.9, ativo: true, estoque: 9 }] };
    db.error = null;
    db.session.mockReturnValue({ user: { id: "a" } });
    db.write.mockResolvedValue({ error: null });
  });
  afterEach(() => { cleanup(); vi.resetAllMocks(); vi.useRealTimers(); });
  it("does not overwrite unseen remote items when a read fails", async () => {
    vi.useFakeTimers();
    db.read.mockResolvedValue({ data: null, error: { message: "offline" } });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    await act(async () => { result.current.addItem(ITEMS[0]); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.read).toHaveBeenCalledOnce();
    expect(db.write).not.toHaveBeenCalled();
  });
  it("keeps the anonymous merge but never shares a signed-in cart or coupon across accounts", async () => {
    localStorage.setItem("laregence_cart", JSON.stringify([ITEMS[0]]));
    db.read.mockResolvedValue({ data: { items: [] }, error: null });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { result.current.setCupom("A"); result.current.setDesconto(10); });
    expect(result.current.items).toHaveLength(1);
    const notify = db.subscribe.mock.calls[0][0];
    await act(async () => { notify("SIGNED_OUT", null); });
    expect(result.current.cupom).toBeNull();
    expect(result.current.desconto).toBe(0);
    expect(result.current.items).toHaveLength(0);
    expect(db.write).not.toHaveBeenCalled();
    await act(async () => { notify("SIGNED_IN", { user: { id: "b" } }); });
    expect(result.current.items).toHaveLength(0);
    expect(db.read).toHaveBeenCalledTimes(2);
  });
  it("sends just one clear to the account", async () => {
    vi.useFakeTimers();
    db.read.mockResolvedValue({ data: { items: [ITEMS[0]] }, error: null });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    act(() => result.current.clearCart());
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledOnce();
    expect(db.write.mock.calls[0][0]).toEqual({ user_id: "a", items: [] });
  });
  it("ignores a late remote read after the cart is cleared", async () => {
    let finish!: (reply: unknown) => void;
    db.read.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await waitFor(() => expect(db.read).toHaveBeenCalledOnce());
    act(() => result.current.clearCart());
    await act(async () => { finish({ data: { items: [ITEMS[0]] } }); });
    expect(result.current.items).toEqual([]);
  });
});
