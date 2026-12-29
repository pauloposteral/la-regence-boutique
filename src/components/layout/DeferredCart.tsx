import { lazy, Suspense } from "react";
import { useCart } from "@/contexts/CartContext";

const CartDrawer = lazy(() => import("@/components/cart/CartDrawer"));

/** The basket state lives in CartProvider. The drawer only needs code on the first open. */
const DeferredCart = () => {
  const { isOpen, closeCart } = useCart();
  if (!isOpen) return null;
  return (
    <Suspense fallback={
      <div className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl bg-card px-4 py-2 text-foreground shadow-lg">
        <span role="status">Abrindo carrinho…</span>
        <button type="button" className="min-h-11 underline" onClick={closeCart}>Cancelar</button>
      </div>
    }>
      <CartDrawer />
    </Suspense>
  );
};

export default DeferredCart;
