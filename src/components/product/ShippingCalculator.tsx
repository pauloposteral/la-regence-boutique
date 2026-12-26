import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { deliveryTime, type ShippingOption } from "@/components/checkout/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { arrivalText } from "@/lib/arrival";
import { recallCep, rememberCep } from "@/lib/cepMemory";
import { maskCep } from "@/lib/masks";
import { formatBRL, moneyValue } from "@/lib/money";
import { FREE_SHIPPING } from "@/lib/storeInfo";
import { cn } from "@/lib/utils";

interface ShippingCalculatorProps {
  produtoId: string;
  varianteId?: string | null;
  quantidade: number;
  precoUnitario: number;
  /** What to show while there is no answer, in place of the line about free shipping. */
  children?: ReactNode;
}

const MAX_OPTIONS = 4;
/** Tapping + three times asks the carriers once. */
const SETTLE_MS = 400;

class UnknownCep extends Error {}

async function askCarriers(cep: string, { produtoId, varianteId, quantidade, precoUnitario }: Omit<ShippingCalculatorProps, "children">): Promise<ShippingOption[]> {
  const { data, error } = await supabase.functions.invoke("calcular-frete", {
    body: {
      cep_destino: cep,
      // WHY: free shipping starts lower in São Paulo, and CEPs from 01000 to 19999 are all from there.
      estado: cep < "20000000" ? "SP" : undefined,
      subtotal: precoUnitario * quantidade,
      items: [{ produtoId, varianteId: varianteId || null, quantidade }],
    },
  });
  // WHY 422: the carrier answers it to a CEP that does not exist; trying again would not help.
  if ((error as { context?: { status?: number } } | null)?.context?.status === 422) throw new UnknownCep();
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return ((data?.options ?? []) as ShippingOption[]).slice(0, MAX_OPTIONS).map((option) => {
    const price = moneyValue(option.price);
    if (price < 0 || (option.free && price !== 0)) throw new Error("Frete inválido");
    return { ...option, price };
  });
}

/** Price and day of arrival for a CEP. The answer follows the number of packs, which is what frees the shipping. */
const ShippingCalculator = ({ produtoId, varianteId = null, quantidade, precoUnitario, children }: ShippingCalculatorProps) => {
  const [typed, setTyped] = useState(() => maskCep(recallCep()));
  const [asked, setAsked] = useState(recallCep);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!asked) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      askCarriers(asked, { produtoId, varianteId, quantidade, precoUnitario })
        .then((received) => {
          if (cancelled) return;
          setOptions(received.length > 0 ? received : null);
          if (received.length === 0) setError("Nenhuma transportadora atende este CEP. Fale com a gente no WhatsApp.");
        })
        .catch((cause: unknown) => {
          if (cancelled) return;
          console.error("[produto] frete", cause);
          setOptions(null);
          setError(cause instanceof UnknownCep ? "Esse CEP não existe. Confira os números." : "Não deu para calcular agora. Tente de novo.");
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, SETTLE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [asked, attempt, produtoId, varianteId, quantidade, precoUnitario]);

  const calculate = () => {
    const digits = typed.replace(/\D/g, "");
    if (digits.length !== 8) { setError("O CEP tem 8 números."); return; }
    rememberCep(digits);
    setAsked(digits);
    setAttempt((n) => n + 1);
  };

  return (
    <section className="font-body">
      <h2 className="font-body text-base font-semibold text-brown-dark lg:text-base">Quando chega e quanto custa o frete</h2>
      <form onSubmit={(e) => { e.preventDefault(); calculate(); }} className="mt-2 flex gap-2">
        <Input aria-label="CEP para calcular o frete" autoComplete="postal-code" inputMode="numeric" placeholder="Seu CEP" value={typed} onChange={(e) => setTyped(maskCep(e.target.value))} className="h-12 bg-card text-base md:text-base" />
        <Button type="submit" variant="outline" disabled={loading} className="h-12 shrink-0 px-6 text-base">{loading ? <Loader2 className="animate-spin" aria-label="Calculando" /> : "Calcular"}</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-[15px] text-destructive">{error}</p>}
      {options ? (
        <ul aria-busy={loading} aria-live="polite" className={cn("mt-3 divide-y divide-cream-400 transition-opacity", loading && "opacity-50")} aria-label="Opções de envio">
          {options.map((option) => {
            const arrival = arrivalText(option);
            const carrier = `${option.company} ${option.name}`;
            return (
              <li key={option.id} className="flex items-center justify-between gap-4 py-3 text-[15px]">
                <span className="leading-snug">
                  <span className="block font-medium text-brown-dark">{arrival ?? carrier}</span>
                  <span className="text-sm text-muted-foreground">{arrival ? carrier : deliveryTime(option)}</span>
                </span>
                <span className={cn("font-semibold tabular-nums", option.price === 0 ? "text-gold-ink" : "text-brown-dark")}>{option.price === 0 ? "Grátis" : formatBRL(option.price)}</span>
              </li>
            );
          })}
        </ul>
      ) : children ?? (
        <p className="mt-2 text-sm text-muted-foreground">Grátis a partir de {formatBRL(FREE_SHIPPING.saoPaulo)} em SP e de {formatBRL(FREE_SHIPPING.brazil)} no resto do Brasil.</p>
      )}
    </section>
  );
};

export default ShippingCalculator;
