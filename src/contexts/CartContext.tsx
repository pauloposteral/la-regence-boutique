import { moneyValue, effectivePrice, variantPromo, roundMoney } from "@/lib/money";
import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { trackAddToCart } from "@/lib/analytics";
import { sanitizeCartItems, mergeCarts, sanitizeQuantity, MAX_ITEM_QUANTITY } from "@/lib/cartSanitize";

export interface CartItem {
  produtoId: string;
  varianteId?: string;
  nome: string;
  moagem?: string;
  peso?: number;
  preco: number;
  precoPromocional?: number;
  quantidade: number;
  imagemUrl?: string;
  slug: string;
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: CartItem) => void;
  removeItem: (produtoId: string, varianteId?: string) => void;
  updateQuantity: (produtoId: string, varianteId: string | undefined, quantidade: number) => void;
  clearCart: () => void;
  subtotal: number;
  totalItems: number;
  cupom: string | null;
  desconto: number;
  cupomTipo: "desconto" | "frete_gratis" | null;
  setCupom: (code: string | null) => void;
  setDesconto: (value: number) => void;
  setCupomTipo: (tipo: "desconto" | "frete_gratis" | null) => void;
  validatePricesNow: () => Promise<boolean>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "laregence_cart";
const getKey = (produtoId: string, varianteId?: string) => `${produtoId}-${varianteId || "default"}`;

function loadCartFromStorage(): CartItem[] {
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? sanitizeCartItems<CartItem>(JSON.parse(stored)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCartFromStorage);
  const [isOpen, setIsOpen] = useState(false);
  const [cupom, setCupom] = useState<string | null>(null);
  const [desconto, setDesconto] = useState(0);
  const [cupomTipo, setCupomTipo] = useState<"desconto" | "frete_gratis" | null>(null);
  const userIdRef = useRef<string | null>(null);
  const remoteLoadedRef = useRef(false);
  const syncVersion = useRef(0);
  const clearedSnapshot = useRef<CartItem[] | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)); }
    catch { /* Private browsing or a full quota: keep the cart in memory. */ }
  }, [items]);

  // === Cross-device sync ===
  // Merge local + remote on login, then push every change.
  useEffect(() => {
    let disposed = false;
    let authEvent = false;
    const switchUser = async (uid: string | null) => {
      if (disposed || uid === userIdRef.current) return;
      // Only merge an anonymous cart on login. A previous account owns its own items.
      if (userIdRef.current) {
        setItems([]);
        setIsOpen(false);
        setCupom(null);
        setCupomTipo(null);
        setDesconto(0);
        try { localStorage.removeItem(CART_STORAGE_KEY); } catch { /* Storage may be blocked. */ }
      }
      const version = ++syncVersion.current;
      userIdRef.current = uid;
      remoteLoadedRef.current = false;
      if (!uid) return;
      try {
        const { data, error } = await supabase.from("carts").select("items").eq("user_id", uid).maybeSingle();
        // An unreadable cart is not empty. Never push a local snapshot over it.
        if (disposed || error || version !== syncVersion.current || (data && !Array.isArray(data.items))) return;
        const remote = sanitizeCartItems<CartItem>(data?.items ?? []);
        remoteLoadedRef.current = true;
        setItems(local => !disposed && version === syncVersion.current ? mergeCarts<CartItem>(remote, local) : local);
      } catch { /* Stay local until the next successful login. */ }
    };

    const initial = syncVersion.current;
    void supabase.auth.getSession().then(({ data }) => {
      if (!authEvent && initial === syncVersion.current) void switchUser(data.session?.user?.id ?? null);
    }).catch(() => { /* Stay local while offline. */ });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      authEvent = true;
      void switchUser(session?.user?.id ?? null);
    });
    return () => {
      disposed = true;
      userIdRef.current = null;
      remoteLoadedRef.current = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Push items to remote whenever they change (debounced)
  useEffect(() => {
    const uid = userIdRef.current;
    if (!uid || !remoteLoadedRef.current || items === clearedSnapshot.current) return;
    const version = syncVersion.current;
    const handle = setTimeout(() => {
      if (version !== syncVersion.current) return;
      supabase.from("carts").upsert({ user_id: uid, items: items.map(item => ({ ...item })) }, { onConflict: "user_id" })
        .then(() => { /* silent */ });
    }, 600);
    return () => clearTimeout(handle);
  }, [items]);

  // Price validation on cart open
  const lastValidation = useRef(0);
  const validatePricesCore = useCallback(async (currentItems: CartItem[], force = false, quiet = false) => {
    if (currentItems.length === 0) return false;
    const now = Date.now();
    if (!force && now - lastValidation.current < 30000) return false;
    lastValidation.current = now;
    try {
      const productIds = [...new Set(currentItems.map((i) => i.produtoId))];
      const { data: produtos, error: productError } = await supabase.from("produtos").select("id, preco, preco_promocional, ativo, estoque").in("id", productIds);
      if (productError) throw productError;
      const variantIds = currentItems.map((i) => i.varianteId).filter(Boolean) as string[];
      const { data: variantes, error: variantError } = variantIds.length > 0
        ? await supabase.from("variantes").select("id, preco, ativo, estoque").in("id", variantIds)
        : { data: [], error: null };
      if (variantError) throw variantError;

      const prodMap = new Map((produtos || []).map((p) => [p.id, p]));
      const varMap = new Map((variantes || []).map((v) => [v.id, v]));
      let updated = false;
      let repriced = false;

      // Both reads worked, so what is missing left the store: keeping it would block the payment forever.
      // WHY `ativo`: the team is allowed to read products that are off the store, so for them nothing would ever be missing (Paulo, 25/12/2026).
      const stockOf = (item: CartItem) => {
        const row = prodMap.get(item.produtoId);
        const variant = item.varianteId ? varMap.get(item.varianteId) : null;
        if (!row || row.ativo === false || (item.varianteId && (!variant || variant.ativo === false))) return 0;
        return Math.min(row.estoque ?? MAX_ITEM_QUANTITY, variant?.estoque ?? MAX_ITEM_QUANTITY, MAX_ITEM_QUANTITY);
      };
      const gone = currentItems.filter((item) => stockOf(item) < 1);
      if (gone.length > 0) {
        const keys = new Set(gone.map((item) => getKey(item.produtoId, item.varianteId)));
        setItems((prev) => prev.filter((item) => !keys.has(getKey(item.produtoId, item.varianteId))));
        toast.info(`${gone.map((item) => item.nome).join(", ")} saiu da loja e foi tirado do carrinho.`);
        updated = true;
      }

      const validated = currentItems.filter((item) => !gone.includes(item)).map((item) => {
          const prod = prodMap.get(item.produtoId)!;
          const variant = item.varianteId ? varMap.get(item.varianteId) : null;
          const newPreco = moneyValue(variant?.preco ?? prod.preco);
          const newPromo = variantPromo(prod.preco, prod.preco_promocional, newPreco);
          const quantidade = Math.min(item.quantidade, stockOf(item));
          if (newPreco !== item.preco || newPromo !== item.precoPromocional || quantidade !== item.quantidade) {
            updated = true;
            repriced ||= newPreco !== item.preco || newPromo !== item.precoPromocional;
            return { ...item, preco: newPreco, precoPromocional: newPromo, quantidade };
          }
          return item;
        });
      if (validated.some((item) => !currentItems.includes(item))) setItems((prev) => prev.map((item) => {
        const fresh = validated.find((v) => getKey(v.produtoId, v.varianteId) === getKey(item.produtoId, item.varianteId));
        return fresh ? { ...item, preco: fresh.preco, precoPromocional: fresh.precoPromocional, quantidade: Math.min(item.quantidade, stockOf(item)) } : item;
      }));
      if (repriced) toast.info("Alguns preços foram atualizados no seu carrinho.");
      return updated;
    } catch (cause: unknown) {
      console.warn("[carrinho] conferência", cause);
      if (!quiet) toast.error("Não foi possível validar os preços. Tente novamente antes de pagar.");
      return true;
    }
  }, []);

  const validatePrices = useCallback((currentItems: CartItem[]) => validatePricesCore(currentItems, false), [validatePricesCore]);
  const validatePricesNow = useCallback(() => validatePricesCore(items, true), [items, validatePricesCore]);

  // A cart kept on the phone, or brought by the account, may be months old: it is checked as soon as its products are known.
  const known = items.map((item) => getKey(item.produtoId, item.varianteId)).join();
  useEffect(() => {
    if (known) void validatePricesCore(items, true, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: only another set of products asks for another check, not each touch on the quantity.
  }, [known, validatePricesCore]);

  const openCart = useCallback(() => {
    setIsOpen(true);
    validatePrices(items);
  }, [items, validatePrices]);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((item: CartItem) => {
    try { effectivePrice(item.preco, item.precoPromocional); }
    catch { toast.error("Preço inválido. Item não adicionado."); return; }
    setItems((prev) => {
      const key = getKey(item.produtoId, item.varianteId);
      const existing = prev.find((i) => getKey(i.produtoId, i.varianteId) === key);
      if (existing) {
        return prev.map((i) =>
          getKey(i.produtoId, i.varianteId) === key
            ? { ...i, quantidade: Math.min(MAX_ITEM_QUANTITY, i.quantidade + (sanitizeQuantity(item.quantidade) ?? 1)) }
            : i
        );
      }
      return [...prev, { ...item, quantidade: sanitizeQuantity(item.quantidade) ?? 1 }];
    });
    trackAddToCart({ id: item.produtoId, name: item.nome, price: item.precoPromocional ?? item.preco, quantity: item.quantidade });
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((produtoId: string, varianteId?: string) => {
    const key = getKey(produtoId, varianteId);
    setItems((prev) => prev.filter((i) => getKey(i.produtoId, i.varianteId) !== key));
  }, []);

  const updateQuantity = useCallback((produtoId: string, varianteId: string | undefined, quantidade: number) => {
    const q = sanitizeQuantity(quantidade);
    if (q === null) {
      removeItem(produtoId, varianteId);
      return;
    }
    const key = getKey(produtoId, varianteId);
    setItems((prev) =>
      prev.map((i) => (getKey(i.produtoId, i.varianteId) === key ? { ...i, quantidade: q } : i))
    );
  }, [removeItem]);

  const clearCart = useCallback(() => {
    syncVersion.current++;
    const cleared: CartItem[] = [];
    clearedSnapshot.current = cleared;
    setItems(cleared);
    setCupom(null);
    setDesconto(0);
    setCupomTipo(null);
    try { localStorage.removeItem(CART_STORAGE_KEY); }
    catch { /* A blocked storage must not interrupt clearing the account cart. */ }
    const uid = userIdRef.current;
    if (uid) {
      remoteLoadedRef.current = true;
      supabase.from("carts").upsert({ user_id: uid, items: [] }, { onConflict: "user_id" }).then(() => {});
    }
  }, []);

  let subtotal: number;
  try { subtotal = roundMoney(items.reduce((acc, i) => acc + effectivePrice(i.preco, i.precoPromocional) * i.quantidade, 0)); }
  catch { subtotal = NaN; }
  const totalItems = items.reduce((acc, i) => acc + i.quantidade, 0);

  return (
    <CartContext.Provider
      value={{
        items, isOpen, openCart, closeCart, addItem, removeItem, updateQuantity, clearCart,
        subtotal, totalItems, cupom, desconto, cupomTipo, setCupom, setDesconto, setCupomTipo, validatePricesNow,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
