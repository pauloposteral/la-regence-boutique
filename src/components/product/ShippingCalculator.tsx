import { useState } from "react";
import { Loader2 } from "lucide-react";
import { deliveryTime, type ShippingOption } from "@/components/checkout/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { maskCep } from "@/lib/masks";
import { formatBRL, moneyValue } from "@/lib/money";
import { FREE_SHIPPING } from "@/lib/storeInfo";

interface ShippingCalculatorProps {
  produtoId: string;
  varianteId?: string | null;
  quantidade: number;
  precoUnitario: number;
}

const MAX_OPTIONS = 4;

const ShippingCalculator = ({ produtoId, varianteId, quantidade, precoUnitario }: ShippingCalculatorProps) => {
  const [cep, setCep] = useState("");
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [error, setError] = useState("");

  const calculate = async () => {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) { setError("O CEP tem 8 números."); return; }
    setLoading(true);
    setError("");
    setOptions(null);
    try {
      const { data, error: failure } = await supabase.functions.invoke("calcular-frete", {
        body: {
          cep_destino: digits,
          // WHY: free shipping starts lower in São Paulo, and CEPs from 01000 to 19999 are all from there.
          estado: digits < "20000000" ? "SP" : undefined,
          subtotal: precoUnitario * quantidade,
          items: [{ produtoId, varianteId: varianteId || null, quantidade }],
        },
      });
      if (failure) throw failure;
      if (data?.error) throw new Error(data.error);
      const received = ((data?.options ?? []) as ShippingOption[]).map((option) => {
        const price = moneyValue(option.price);
        if (price < 0 || (option.free && price !== 0)) throw new Error("Frete inválido");
        return { ...option, price };
      });
      if (received.length === 0) setError("Nenhuma transportadora atende este CEP. Fale com a gente no WhatsApp.");
      else setOptions(received.slice(0, MAX_OPTIONS));
    } catch (cause: unknown) {
      console.error("[produto] frete", cause);
      setError("Não deu para calcular agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="border-t border-cream-400 pt-5 font-body">
      <h2 className="font-body text-base font-semibold text-brown-dark lg:text-base">Frete e prazo</h2>
      <form onSubmit={(e) => { e.preventDefault(); void calculate(); }} className="mt-2 flex gap-2">
        <Input aria-label="CEP para calcular o frete" autoComplete="postal-code" inputMode="numeric" placeholder="Seu CEP" value={cep} onChange={(e) => setCep(maskCep(e.target.value))} className="h-12 bg-card text-base md:text-base" />
        <Button type="submit" variant="outline" disabled={loading} className="h-12 shrink-0 px-6 text-base">{loading ? <Loader2 className="animate-spin" aria-label="Calculando" /> : "Calcular"}</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-[15px] text-destructive">{error}</p>}
      {options ? (
        <ul className="mt-3 divide-y divide-cream-400" aria-label="Opções de envio">
          {options.map((option) => (
            <li key={option.id} className="flex items-center justify-between gap-4 py-3 text-[15px]">
              <span className="leading-snug"><span className="block font-medium text-brown-dark">{option.company} {option.name}</span><span className="text-sm text-muted-foreground">{deliveryTime(option)}</span></span>
              <span className="font-semibold tabular-nums text-brown-dark">{option.price === 0 ? "Grátis" : formatBRL(option.price)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Grátis a partir de {formatBRL(FREE_SHIPPING.saoPaulo)} em SP e de {formatBRL(FREE_SHIPPING.brazil)} no resto do Brasil.</p>
      )}
    </section>
  );
};

export default ShippingCalculator;
