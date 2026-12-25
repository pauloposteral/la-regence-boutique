import { useState } from "react";
import { ChevronDown, CreditCard, Loader2, Lock, QrCode } from "lucide-react";
import { deliveryTime, type CheckoutForm, type ShippingOption } from "@/components/checkout/types";
import Price from "@/components/Price";
import { Button } from "@/components/ui/button";
import type { CartItem } from "@/contexts/CartContext";
import type { ShippingQuote } from "@/hooks/useShippingQuote";
import { arrivalText } from "@/lib/arrival";
import { choiceRow } from "@/lib/choice";
import { GRIND_LABELS, grindFromParam } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { thumbnail } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";
import { walletOfThisDevice } from "@/lib/wallets";
import StepFrame from "./StepFrame";

export type PayMethod = CheckoutForm["metodoPagamento"];
/** One way of paying, with its own shipping: the free shipping is measured after the 10% of the Pix. */
export interface PayOffer { quote: ShippingQuote; option: ShippingOption | null; total: number | null }

interface PayStepProps {
  item: CartItem;
  form: CheckoutForm;
  offers: Record<PayMethod, PayOffer>;
  paying: PayMethod | null;
  onShipping: (id: string) => void;
  onEdit: () => void;
  onPay: (method: PayMethod) => void;
  onCheckout: () => void;
}

const link = "min-h-11 shrink-0 font-body text-[15px] font-semibold text-gold-ink underline underline-offset-4";
const shippingText = (option: ShippingOption | null) => (!option ? "" : option.price === 0 ? "frete grátis" : `com frete de ${formatBRL(option.price)}`);

/** Third step: one touch pays. Each button already says the final price. */
const PayStep = ({ item, form, offers, paying, onShipping, onEdit, onPay, onCheckout }: PayStepProps) => {
  const [choosing, setChoosing] = useState(false);
  const [wallet] = useState(walletOfThisDevice);
  const { quote, option } = offers.card;
  const options = quote.fresh ? quote.options : [];
  const grind = grindFromParam(item.moagem ?? null);
  const failed = offers.card.quote.error || offers.pix.quote.error;
  // The shipping above is the one of the card. The Pix only speaks of its own when the discount changed it.
  const pixShipping = offers.pix.option && option && offers.pix.option.price !== option.price ? shippingText(offers.pix.option) : "";
  const pixDetail = ["10% a menos", pixShipping].filter(Boolean).join(", ");
  const nobodyDelivers = quote.fresh && options.length === 0;

  const payButton = (method: PayMethod, icon: React.ReactNode, label: string, detail: string, look: string) => {
    const { total } = offers[method];
    const busy = paying === method;
    return (
      <button type="button" disabled={total === null || paying !== null} onClick={() => onPay(method)} aria-busy={busy}
        className={cn("flex min-h-[4.75rem] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left lg:gap-4 lg:px-5 font-body leading-snug transition-[background-color,transform,opacity] active:scale-[0.99] disabled:pointer-events-none", total === null && "opacity-60", paying !== null && !busy && "opacity-40", look)}>
        {busy ? <Loader2 className="h-7 w-7 shrink-0 animate-spin" aria-hidden="true" /> : icon}
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold lg:text-lg">{busy ? "Abrindo o pagamento…" : label}</span>
          <span className="block text-[15px] opacity-85">{detail}</span>
        </span>
        {total !== null && <Price value={total} className="text-[1.6rem] min-[360px]:text-[1.75rem] lg:text-4xl" />}
      </button>
    );
  };

  return (
    <StepFrame>
      <div className="divide-y divide-cream-500 border-b border-cream-500 font-body">
        <div className="flex items-center gap-3 pb-3">
          {item.imagemUrl && <img src={thumbnail(item.imagemUrl)} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-xl bg-photo object-cover object-[50%_80%]" />}
          <p className="min-w-0 flex-1 text-[15px] leading-snug text-brown">
            <strong className="block text-base font-semibold text-brown-dark">{item.nome}</strong>
            {item.quantidade} {item.quantidade === 1 ? "pacote" : "pacotes"}{grind ? `, ${grind === "graos" ? "em grãos" : `moagem ${GRIND_LABELS[grind].toLowerCase()}`}` : ""}
          </p>
        </div>
        <div className="flex items-start justify-between gap-4 py-3">
          <p className="min-w-0 text-[15px] leading-snug text-brown">
            <strong className="block text-base font-semibold text-brown-dark">{form.nome}</strong>
            {form.logradouro}, {form.numero}{form.complemento ? `, ${form.complemento}` : ""}. {form.cidade}/{form.estado}
          </p>
          <button type="button" onClick={onEdit} aria-label="Mudar os dados e o endereço" className={`${link} -mt-2`}>Mudar</button>
        </div>
        <div className="py-3" aria-live="polite">
          {option ? (
            <div className="flex items-start justify-between gap-4">
              <p className="min-w-0 text-[15px] leading-snug text-brown">
                <strong className="block text-base font-semibold text-brown-dark">{arrivalText(option) ?? deliveryTime(option)}</strong>
                {option.company} {option.name}, {option.price === 0 ? "frete grátis" : formatBRL(option.price)}
              </p>
              {options.length > 1 && (
                <button type="button" aria-expanded={choosing} onClick={() => setChoosing(!choosing)} className={`${link} -mt-2 inline-flex items-center gap-1`}>Outro envio <ChevronDown className={cn("h-4 w-4 transition-transform", choosing && "rotate-180")} aria-hidden="true" /></button>
              )}
            </div>
          ) : failed ? (
            <div role="alert">
              <p className="text-base text-destructive">Não deu para calcular o frete agora.</p>
              <Button type="button" variant="outline" className="mt-2" onClick={() => { offers.card.quote.refresh(); offers.pix.quote.refresh(); }}>Calcular de novo</Button>
            </div>
          ) : nobodyDelivers ? (
            <p className="text-base text-brown">Nenhuma transportadora atende este CEP. Fale com a gente no WhatsApp.</p>
          ) : (
            <p className="flex min-h-11 items-center gap-3 text-base text-brown"><Loader2 className="h-5 w-5 animate-spin text-gold-ink" aria-hidden="true" /> Calculando quando chega…</p>
          )}
          {choosing && (
            <div className="mt-3 space-y-2" role="radiogroup" aria-label="Forma de envio">
              {options.map((item) => {
                const selected = item.id === option?.id;
                return (
                  <label key={item.id} className={choiceRow(selected, "flex min-h-14 items-center gap-3 px-4 py-2")}>
                    <input type="radio" name="envio" checked={selected} onChange={() => { onShipping(String(item.id)); setChoosing(false); }} className="h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
                    <span className="flex-1 text-[15px] leading-snug"><span className="block font-semibold text-brown-dark">{arrivalText(item) ?? deliveryTime(item)}</span>{item.company} {item.name}</span>
                    <span className="text-[15px] font-semibold tabular-nums text-brown-dark">{item.price === 0 ? "Grátis" : formatBRL(item.price)}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {payButton("pix", <QrCode className="h-7 w-7 shrink-0" strokeWidth={1.7} aria-hidden="true" />, "Pix", pixDetail, "bg-primary text-primary-foreground hover:bg-gold-light")}
        {payButton("card", <CreditCard className="h-7 w-7 shrink-0" strokeWidth={1.7} aria-hidden="true" />, wallet ? `Cartão ou ${wallet}` : "Cartão de crédito", shippingText(offers.card.option) || "crédito", "bg-brown-deep text-cream-100 hover:bg-brown-dark")}
      </div>
      <p className="mt-4 flex items-center gap-2 font-body text-[15px] leading-snug text-brown"><Lock className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" /> Você paga na página segura do Stripe.</p>
      <button type="button" onClick={onCheckout} className={link}>É presente ou tem cupom?</button>
    </StepFrame>
  );
};

export default PayStep;
