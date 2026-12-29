import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { productQuery, type Produto } from "@/hooks/useProdutos";
import { useQuickBuy } from "@/hooks/useQuickBuy";
import { isAvailable, isCoffee } from "@/lib/catalog";

const loadSheet = () => import("./QuickBuySheet");
const QuickBuySheet = lazy(loadSheet);
/** After the page settled: the window and the coffees are already here when the customer touches one. */
const WARM_UP_MS = 1800;

/** The quick purchase, over any page of the store. */
const QuickBuy = () => {
  const quickBuy = useQuickBuy();
  const queries = useQueryClient();
  const { request, arrivedByLink, settle } = quickBuy;
  // The window keeps its last coffee while it slides away.
  const [shown, setShown] = useState(request);
  if (request && (request.slug !== shown?.slug || request.grind !== shown.grind || request.weight !== shown.weight || request.packs !== shown.packs)) setShown(request);

  const settled = useRef("");
  useEffect(() => {
    if (!arrivedByLink || settled.current === window.location.href) return;
    settled.current = window.location.href;
    settle();
  }, [arrivedByLink, settle]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const products = queries.getQueryData<Produto[]>(["produtos"]) ?? [];
      const coffees = products.filter((product) => isCoffee(product) && isAvailable(product)).slice(0, 4);
      if (coffees.length === 0) return;
      void loadSheet().catch((error: unknown) => console.warn("[compra rápida] ainda não carregada", error));
      coffees.forEach((coffee) => void queries.prefetchQuery(productQuery(coffee.slug)));
    }, WARM_UP_MS);
    return () => clearTimeout(timer);
  }, [queries]);

  if (!shown) return null;
  return <Suspense fallback={null}><QuickBuySheet request={shown} open={Boolean(request)} quickBuy={quickBuy} /></Suspense>;
};

export default QuickBuy;
