import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CEP_MESSAGES, useCepLookup } from "@/hooks/useCepLookup";
import type { ShippingQuote } from "@/hooks/useShippingQuote";
import { maskCep } from "@/lib/masks";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import Field from "./Field";
import { deliveryTime, shippingSelection, type StepProps } from "./types";

const DeliveryStep = ({ form, errors, update, quote }: StepProps & { quote: ShippingQuote }) => {
  const cepStatus = useCepLookup(form.cep, Boolean(form.logradouro), update);

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-semibold text-brown-dark">Para onde vai o café?</h2>
      <Field id="checkout-cep" label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" wrapperClassName="sm:max-w-xs"
        value={form.cep} error={errors.cep} hint={CEP_MESSAGES[cepStatus]} onChange={(value) => update({ cep: maskCep(value) })} />
      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <Field id="checkout-logradouro" label="Rua" autoComplete="address-line1" value={form.logradouro} error={errors.logradouro} onChange={(logradouro) => update({ logradouro })} />
        <Field id="checkout-numero" label="Número" value={form.numero} error={errors.numero} onChange={(numero) => update({ numero })} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="checkout-complemento" label="Complemento (opcional)" autoComplete="address-line2" value={form.complemento} onChange={(complemento) => update({ complemento })} />
        <Field id="checkout-bairro" label="Bairro" autoComplete="address-level3" value={form.bairro} error={errors.bairro} onChange={(bairro) => update({ bairro })} />
      </div>
      <div className="grid grid-cols-[1fr_5.5rem] gap-5">
        <Field id="checkout-cidade" label="Cidade" autoComplete="address-level2" value={form.cidade} error={errors.cidade} onChange={(cidade) => update({ cidade })} />
        <Field id="checkout-estado" label="UF" autoComplete="address-level1" maxLength={2} value={form.estado} error={errors.estado} onChange={(value) => update({ estado: value.toUpperCase() })} />
      </div>

      <fieldset className="border-t border-cream-400 pt-6" aria-busy={quote.loading}>
        <legend className="sr-only">Forma de envio</legend>
        <h3 className="mb-3 font-display text-xl font-semibold text-brown-dark lg:text-xl">Forma de envio</h3>
        {quote.loading ? (
          <p className="flex items-center gap-3 py-4 font-body text-base text-brown" role="status"><Loader2 className="h-5 w-5 animate-spin text-gold-ink" aria-hidden="true" /> Calculando o frete…</p>
        ) : quote.error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4" role="alert">
            <p className="font-body text-base text-destructive">{quote.error}</p>
            <Button variant="outline" className="mt-3" onClick={quote.refresh}>Calcular de novo</Button>
          </div>
        ) : quote.fresh && quote.options.length > 0 ? (
          <div className="space-y-2.5">
            {quote.options.map((option) => {
              const selected = form.frete === String(option.id);
              return (
                <label key={option.id} className={cn("flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border-2 px-4 py-3 font-body transition-colors", selected ? "border-gold bg-gold/10" : "border-cream-400 bg-background hover:border-gold/50")}>
                  <input type="radio" name="shipping" aria-label={`${option.company} · ${option.name}`} checked={selected} onChange={() => update(shippingSelection(option))} className="h-5 w-5 shrink-0 accent-gold" />
                  <span className="flex-1 leading-snug">
                    <span className="block text-base font-medium text-brown-dark">{option.company} {option.name}</span>
                    <span className="text-sm text-muted-foreground">{deliveryTime(option)}</span>
                  </span>
                  <span className="text-base font-semibold tabular-nums text-brown-dark">{option.price === 0 ? "Grátis" : formatBRL(option.price)}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="font-body text-base text-muted-foreground">{quote.fresh ? "Nenhuma transportadora atende este CEP. Fale com a gente no WhatsApp." : "As opções aparecem quando o CEP estiver completo."}</p>
        )}
      </fieldset>

      <div className="border-t border-cream-400 pt-5">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-base text-brown-dark">
          <input type="checkbox" checked={form.presente} onChange={(e) => update({ presente: e.target.checked })} className="h-5 w-5 accent-gold" />
          É um presente
        </label>
        {form.presente && (
          <Field id="checkout-mensagem" label="Mensagem para quem vai receber (opcional)" maxLength={300} wrapperClassName="mt-3" value={form.mensagemPresente} onChange={(mensagemPresente) => update({ mensagemPresente })} />
        )}
      </div>
    </div>
  );
};

export default DeliveryStep;
