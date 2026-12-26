import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { quickBuySearch, readQuickBuy, withoutQuickBuy, type QuickBuyRequest } from "@/lib/quickBuy";

/** The coffee, the address, who receives, the payment. */
export type QuickBuyStep = 0 | 1 | 2 | 3;
interface QuickBuyState { step: QuickBuyStep; depth: number }

/**
 * Opens the quick purchase over the page and walks through it. Each step is an entry of the history, so the back
 * button of the phone goes one step back and, at the first one, closes it. `depth` counts those entries.
 */
export function useQuickBuy() {
  const navigate = useNavigate();
  const location = useLocation();

  return useMemo(() => {
    const { pathname, search, hash } = location;
    const state = (location.state as { quickBuy?: QuickBuyState } | null)?.quickBuy;
    const request = readQuickBuy(new URLSearchParams(search));
    const step = state?.step ?? 0;
    const depth = state?.depth ?? 0;
    const go = (to: QuickBuyStep, at: number, where = search, replace = false) =>
      navigate({ pathname, search: where, hash }, { state: { quickBuy: { step: to, depth: at } }, replace });

    return {
      request, step,
      /** Someone arrived straight at this address: the page has to be behind it before the first step. */
      arrivedByLink: Boolean(request) && !state,
      open: (wanted: QuickBuyRequest, at: QuickBuyStep = 0) => go(at, 1, quickBuySearch(search, wanted)),
      settle: () => {
        navigate({ pathname, search: withoutQuickBuy(search), hash }, { replace: true });
        go(0, 1);
      },
      goTo: (to: QuickBuyStep) => go(to, depth + 1),
      back: () => (depth > 1 ? navigate(-1) : go((step > 0 ? step - 1 : 0) as QuickBuyStep, depth, search, true)),
      close: () => (depth > 0 ? navigate(-depth) : navigate({ pathname, search: withoutQuickBuy(search), hash }, { replace: true })),
    };
  }, [location, navigate]);
}
