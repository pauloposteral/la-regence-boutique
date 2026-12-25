import { useCallback, useEffect, useRef, useState } from "react";
import type { ShippingOption } from "@/components/checkout/types";
import type { CartItem } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { moneyValue } from "@/lib/money";

export type CouponPreview = { valid: true; tipo: "desconto" | "frete_gratis"; desconto: number } | { valid: false };

interface QuoteInput {
  enabled: boolean;
  cep: string;
  state: string;
  items: CartItem[];
  subtotal: number;
  coupon: string | null;
  paymentMethod: "card" | "pix";
  /** Called with every valid quote, before it counts as fresh. */
  onQuote: (options: ShippingOption[]) => void;
  /** Called when the cart has a coupon: the quote already checked it against the server prices. */
  onCoupon: (coupon: CouponPreview) => void;
}

export interface ShippingQuote {
  options: ShippingOption[];
  loading: boolean;
  error: string;
  /** True only while the options match the current address, cart, coupon and payment method. */
  fresh: boolean;
  refresh: () => void;
}

/** Quote from Melhor Envio, asked again whenever anything it depends on changes. */
export function useShippingQuote({ enabled, cep, state, items, subtotal, coupon, paymentMethod, onQuote, onCoupon }: QuoteInput): ShippingQuote {
  const [options, setOptions] = useState<ShippingOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quotedKey, setQuotedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const handlers = useRef({ onQuote, onCoupon });
  handlers.current = { onQuote, onCoupon };

  const cepDigits = cep.replace(/\D/g, "");
  const ready = enabled && cepDigits.length === 8 && /^[A-Z]{2}$/.test(state) && items.length > 0;
  const key = JSON.stringify([
    cepDigits, state, coupon ?? "", paymentMethod, subtotal, attempt,
    items.map((item) => [item.produtoId, item.varianteId ?? null, item.quantidade]),
  ]);

  useEffect(() => {
    if (!ready) { setLoading(false); setError(""); return; }
    let cancelled = false;
    setLoading(true);
    setError("");
    setQuotedKey(null);

    (async () => {
      try {
        const { data, error: failure } = await supabase.functions.invoke("calcular-frete", {
          body: {
            cep_destino: cepDigits,
            estado: state,
            subtotal,
            cupom_codigo: coupon,
            metodo_pagamento: paymentMethod,
            items: items.map((item) => ({ produtoId: item.produtoId, varianteId: item.varianteId || null, quantidade: item.quantidade })),
          },
        });
        if (cancelled) return;
        if (failure) throw failure;
        if (data?.error) throw new Error(data.error);
        const received = parseOptions(data?.options);
        if (coupon) {
          const preview = parseCoupon(data?.coupon, subtotal);
          handlers.current.onCoupon(preview);
          // Removing the coupon changes the key, which starts a new quote.
          if (!preview.valid) return;
        }
        setOptions(received);
        handlers.current.onQuote(received);
        setQuotedKey(key);
      } catch (cause: unknown) {
        if (cancelled) return;
        console.error("[checkout] frete", cause);
        setError("Não deu para calcular o frete. Confira o CEP e tente de novo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: `key` holds every input of the quote.
  }, [ready, key]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { options, loading, error, fresh: ready && !loading && quotedKey === key, refresh };
}

function parseOptions(value: unknown): ShippingOption[] {
  return (Array.isArray(value) ? (value as ShippingOption[]) : []).map((option) => {
    const price = moneyValue(option.price);
    if (price < 0 || (option.free && price !== 0)) throw new Error("Frete inválido");
    return { ...option, price };
  });
}

function parseCoupon(value: unknown, subtotal: number): CouponPreview {
  const coupon = value as { valid?: unknown; tipo?: unknown; desconto?: unknown } | null | undefined;
  if (!coupon || typeof coupon.valid !== "boolean") throw new Error("Cupom não validado na cotação");
  if (!coupon.valid) return { valid: false };
  const discount = moneyValue(coupon.desconto);
  if (discount < 0 || discount > subtotal || (coupon.tipo !== "desconto" && coupon.tipo !== "frete_gratis")) throw new Error("Desconto inválido na cotação");
  return { valid: true, tipo: coupon.tipo, desconto: coupon.tipo === "frete_gratis" ? 0 : discount };
}
