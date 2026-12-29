import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "./CartContext";

const db = vi.hoisted(() => ({ subscribe: vi.fn(), read: vi.fn(), write: vi.fn(), session: vi.fn(), rows: {} as Record<string, unknown[]>, error: null as { message: string } | null, info: vi.fn(), toastError: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: (await db.session()) ?? null } }), getUser: async () => ({ data: { user: null } }), onAuthStateChange: (listener: unknown) => { db.subscribe(listener); return { data: { subscription: { unsubscribe: () => {} } } }; } },
  from: (table: string) => ({ upsert: db.write, select: () => ({ eq: () => ({ maybeSingle: db.read }), in: async () => ({ data: db.rows[table] ?? [], error: db.error }) }) }),
} }));
vi.mock("sonner", () => ({ toast: { info: db.info, error: db.toastError, success: vi.fn() } }));
vi.mock("@/lib/analytics", () => ({ trackAddToCart: vi.fn() }));

const GUEST_CART_KEY = "laregence_cart_guest_v2";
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
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(ITEMS));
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
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify([{ ...ITEMS[0], quantidade: 99 }]));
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
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify([ITEMS[0]]));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { result.current.updateQuantity("mel", undefined, 2); });
    expect(result.current.subtotal).toBe(159.8);
    act(() => result.current.clearCart());
    expect(localStorage.getItem(GUEST_CART_KEY)).toBeNull();
  });
});

describe("account cart synchronization", () => {
  beforeEach(() => {
    localStorage.removeItem(GUEST_CART_KEY);
    db.rows = { produtos: ITEMS.map(item => ({ id: item.produtoId, preco: item.preco, ativo: true, estoque: 9 })) };
    db.error = null;
    db.session.mockReturnValue({ user: { id: "a" } });
    db.write.mockResolvedValue({ error: null });
  });
  afterEach(() => { cleanup(); localStorage.removeItem("laregence_cart"); vi.resetAllMocks(); vi.useRealTimers(); });

  it("keeps an unowned legacy snapshot intact but never displays it or sends it to an account", async () => {
    vi.useFakeTimers();
    const legacy = JSON.stringify([ITEMS[0]]);
    localStorage.setItem("laregence_cart", legacy);
    db.read.mockResolvedValue({ data: { items: [ITEMS[1]] }, error: null });
    const frames: string[][] = [];
    const { result } = renderHook(() => {
      const cart = useCart();
      frames.push(cart.items.map(item => item.produtoId));
      return cart;
    }, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(result.current.items.map(item => item.produtoId)).toEqual(["cacau"]);
    expect(frames.flat()).not.toContain("mel");
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    for (const [payload] of db.write.mock.calls) {
      expect(payload.items.map((item: typeof ITEMS[number]) => item.produtoId)).toEqual(["cacau"]);
    }
    expect(localStorage.getItem("laregence_cart")).toBe(legacy);
  });

  it.each([null, "b"])("never exposes a previous account during a cold start with session %s", async (nextId) => {
    vi.useFakeTimers();
    db.read.mockResolvedValueOnce({ data: { items: [ITEMS[0]] }, error: null })
      .mockResolvedValue({ data: { items: [] }, error: null });
    const previous = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(previous.result.current.items[0].produtoId).toBe("mel");
    previous.unmount(); // Browser closed without SIGNED_OUT.

    let hydrate!: (session: unknown) => void;
    db.session.mockReturnValue(new Promise(resolve => { hydrate = resolve; }));
    const frames: string[][] = [];
    const { result } = renderHook(() => {
      const cart = useCart();
      frames.push(cart.items.map(item => item.produtoId));
      return cart;
    }, { wrapper: CartProvider });
    expect(result.current.items).toEqual([]);
    await act(async () => { hydrate(nextId ? { user: { id: nextId } } : null); });
    expect(frames.flat()).toEqual([]);
    await act(async () => { result.current.addItem(ITEMS[1]); });
    if (!nextId) {
      const notify = db.subscribe.mock.calls[1][0];
      await act(async () => { notify("SIGNED_IN", { user: { id: "b" } }); });
    }
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledOnce();
    expect(db.write.mock.calls[0][0]).toEqual({ user_id: "b", items: [expect.objectContaining({ produtoId: "cacau" })] });
  });

  it("restores guest items across reloads and merges them once on the first login", async () => {
    vi.useFakeTimers();
    db.session.mockReturnValue(null);
    db.read.mockResolvedValue({ data: { items: [ITEMS[1]] }, error: null });
    const guest = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { guest.result.current.addItem(ITEMS[0]); });
    guest.unmount();

    const { result } = renderHook(useCart, { wrapper: CartProvider });
    expect(result.current.items.map(item => item.produtoId)).toEqual(["mel"]);
    const notify = db.subscribe.mock.calls[1][0];
    await act(async () => { notify("SIGNED_IN", { user: { id: "a" } }); });
    expect(result.current.items.map(item => item.produtoId).sort()).toEqual(["cacau", "mel"]);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledOnce();
    expect(localStorage.getItem(GUEST_CART_KEY)).toBeNull();
    await act(async () => { notify("SIGNED_IN", { user: { id: "b" } }); });
    expect(result.current.items.map(item => item.produtoId)).toEqual(["cacau"]);
  });

  it.each(["read", "write"])("retains only the original guest items if the first account %s fails", async (failure) => {
    vi.useFakeTimers();
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify([ITEMS[0]]));
    const offline = { message: "offline" };
    db.read.mockResolvedValue(failure === "read" ? { data: null, error: offline } : { data: { items: [ITEMS[1]] }, error: null });
    db.write.mockResolvedValue({ error: offline });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    await act(async () => { result.current.addItem(ITEMS[1]); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledTimes(failure === "read" ? 0 : 1);
    expect(JSON.parse(localStorage.getItem(GUEST_CART_KEY)!)).toEqual([expect.objectContaining({ produtoId: "mel" })]);
  });

  it("does not overwrite unseen remote items when a read fails", async () => {
    vi.useFakeTimers();
    db.read.mockResolvedValue({ data: null, error: { message: "offline" } });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    await act(async () => { result.current.addItem(ITEMS[0]); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.read).toHaveBeenCalledOnce();
    act(() => result.current.clearCart());
    expect(db.write).not.toHaveBeenCalled();
  });
  it("keeps the anonymous merge but never shares a signed-in cart or coupon across accounts", async () => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify([ITEMS[0]]));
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
  it("does not restore guest or legacy items after logout and a fresh start", async () => {
    const legacy = JSON.stringify([ITEMS[1]]);
    localStorage.setItem("laregence_cart", legacy);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify([ITEMS[0]]));
    db.read.mockResolvedValue({ data: { items: [ITEMS[1]] }, error: null });
    const signedIn = renderHook(useCart, { wrapper: CartProvider });
    await waitFor(() => expect(signedIn.result.current.items).toHaveLength(2));
    const notify = db.subscribe.mock.calls[0][0];
    await act(async () => { notify("SIGNED_OUT", null); });
    expect(signedIn.result.current.items).toEqual([]);
    signedIn.unmount();

    db.session.mockReturnValue(null);
    const guest = renderHook(useCart, { wrapper: CartProvider });
    expect(guest.result.current.items).toEqual([]);
    await act(async () => { await Promise.resolve(); });
    expect(guest.result.current.items).toEqual([]);
    expect(localStorage.getItem("laregence_cart")).toBe(legacy);
    expect(localStorage.getItem(GUEST_CART_KEY)).toBeNull();
  });

  it("keeps items added before and during the account read without caching signed-in edits", async () => {
    vi.useFakeTimers();
    let finish!: (reply: unknown) => void;
    db.session.mockReturnValue(null);
    db.read.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { result.current.addItem(ITEMS[0]); });
    const notify = db.subscribe.mock.calls[0][0];
    await act(async () => { notify("SIGNED_IN", { user: { id: "a" } }); });
    await act(async () => { result.current.addItem(ITEMS[1]); });
    expect(JSON.parse(localStorage.getItem(GUEST_CART_KEY)!)).toEqual([expect.objectContaining({ produtoId: "mel" })]);
    await act(async () => { finish({ data: { items: [] }, error: null }); });
    expect(result.current.items.map(item => item.produtoId).sort()).toEqual(["cacau", "mel"]);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledOnce();
    expect(db.write.mock.calls[0][0]).toEqual({ user_id: "a", items: result.current.items });
    expect(localStorage.getItem(GUEST_CART_KEY)).toBeNull();
  });

  it("does not announce items from a previous account when its price check finishes late", async () => {
    db.info.mockClear();
    db.read.mockResolvedValueOnce({ data: { items: [ITEMS[0]] }, error: null })
      .mockResolvedValue({ data: { items: [ITEMS[1]] }, error: null });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await waitFor(() => expect(result.current.items[0]?.produtoId).toBe("mel"));
    const notify = db.subscribe.mock.calls[0][0];
    db.rows = { produtos: [{ id: "cacau", preco: 39.9, ativo: true, estoque: 9 }] };
    await act(async () => {
      const checkPrevious = result.current.validatePricesNow();
      notify("SIGNED_IN", { user: { id: "b" } });
      await checkPrevious;
    });
    expect(result.current.items.map(item => item.produtoId)).toEqual(["cacau"]);
    expect(db.info).not.toHaveBeenCalledWith(expect.stringContaining("LR Mel"));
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
  it("re-reads after a clear during login and restores the merged additions on reload", async () => {
    vi.useFakeTimers();
    let initial!: (reply: unknown) => void;
    let fresh!: (reply: unknown) => void;
    let saved = [ITEMS[0]];
    db.read.mockReturnValueOnce(new Promise(resolve => { initial = resolve; }))
      .mockReturnValueOnce(new Promise(resolve => { fresh = resolve; }))
      .mockImplementation(async () => ({ data: { items: saved }, error: null }));
    db.write.mockImplementation(async ({ items }) => { saved = items; return { error: null }; });
    const { result, unmount } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(db.read).toHaveBeenCalledOnce();
    act(() => result.current.clearCart());
    expect(db.read).toHaveBeenCalledOnce();
    await act(async () => { result.current.addItem(ITEMS[1]); });
    expect(db.read).toHaveBeenCalledTimes(2);
    await act(async () => { result.current.updateQuantity("cacau", undefined, 2); });
    await act(async () => { initial({ data: { items: [] }, error: null }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.read).toHaveBeenCalledTimes(2);
    expect(db.write).not.toHaveBeenCalled();

    await act(async () => { fresh({ data: { items: saved }, error: null }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.write).toHaveBeenCalledOnce();
    expect(saved.map(item => [item.produtoId, item.quantidade]).sort()).toEqual([["cacau", 2], ["mel", 1]]);
    unmount();
    const reopened = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(reopened.result.current.items).toEqual(saved);
  });

  it("protects unread items when the retry fails and resumes on a later edit", async () => {
    vi.useFakeTimers();
    let initial!: (reply: unknown) => void;
    db.read.mockReturnValueOnce(new Promise(resolve => { initial = resolve; }))
      .mockResolvedValueOnce({ data: null, error: { message: "offline" } })
      .mockResolvedValueOnce({ data: { items: [ITEMS[0]] }, error: null });
    const { result } = renderHook(useCart, { wrapper: CartProvider });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    act(() => result.current.clearCart());
    await act(async () => { result.current.addItem(ITEMS[1]); });
    await act(async () => { initial({ data: { items: [] }, error: null }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.read).toHaveBeenCalledTimes(2);
    expect(db.write).not.toHaveBeenCalled();
    expect(result.current.items.map(item => item.produtoId)).toEqual(["cacau"]);
    await act(async () => { result.current.updateQuantity("cacau", undefined, 2); });
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(db.read).toHaveBeenCalledTimes(3);
    expect(db.write).toHaveBeenCalledOnce();
    expect(result.current.items.map(item => item.produtoId).sort()).toEqual(["cacau", "mel"]);
    expect(db.write.mock.calls[0][0]).toEqual({ user_id: "a", items: result.current.items });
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
