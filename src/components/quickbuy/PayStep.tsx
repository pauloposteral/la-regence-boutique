import { useState } from "react";
import { ChevronDown, CreditCard, Loader2, Lock, QrCode } from "lucide-react";
import { deliveryTime, type CheckoutForm, type ShippingOption, type UpdateForm } from "@/components/checkout/types";
import Price from "@/components/Price";
import PackPhoto from "@/components/product/PackPhoto";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CartItem } from "@/contexts/CartContext";
import type { ShippingQuote } from "@/hooks/useShippingQuote";
import { arrivalText } from "@/lib/arrival";
import { coffeeName } from "@/lib/catalog";
import { choiceRow } from "@/lib/choice";
import { GRIND_LABELS, grindFromParam, weightLabel } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { packArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { walletOfThisDevice } from "@/lib/wallets";
import StepFrame from "./StepFrame";

export type PayMethod = CheckoutForm["metodoPagamento"];
/** One way of paying, with its own shipping: the free shipping is measured after the 10% of the Pix. */
export interface PayOffer { quote: ShippingQuote; option: ShippingOption | null; total: number | null }

interface PayStepProps {
  items: CartItem[];
  form: CheckoutForm;
  offers: Record<PayMethod, PayOffer>;
  paying: PayMethod | null;
  onShipping: (id: string) => void;
  onEdit: () => void;
  onPay: (method: PayMethod) => void;
  update: UpdateForm;
  /** Only for a coffee bought alone: the coupon is typed in the cart. */
  onCoupon?: () => void;
}

const link = "min-h-11 shrink-0 font-body text-[15px] font-semibold text-gold-ink underline underline-offset-4";
const shippingText = (option: ShippingOption | null) => (!option ? "" : option.price === 0 ? "frete grátis" : `com frete de ${formatBRL(option.price)}`);

/** Third step: one touch pays. Each button already says the final price. */
const PayStep = ({ items, form, offers, paying, onShipping, onEdit, onPay, update, onCoupon }: PayStepProps) => {
  const [choosing, setChoosing] = useState(false);
  const [wallet] = useState(walletOfThisDevice);
  const { quote, option } = offers.card;
  const options = quote.fresh ? quote.options : [];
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
        className={cn("flex min-h-[4.25rem] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left lg:gap-4 lg:px-5 font-body leading-snug transition-[background-color,transform,opacity] active:scale-[0.99] disabled:pointer-events-none", total === null && "opacity-60", paying !== null && !busy && "opacity-40", look)}>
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
        <OrderLine items={items} />
        <div className="flex items-start justify-between gap-4 py-2.5">
          <p className="min-w-0 text-[15px] leading-snug text-brown">
            <strong className="block text-base font-semibold text-brown-dark">{form.nome}</strong>
            {form.logradouro}, {form.numero}{form.complemento ? `, ${form.complemento}` : ""}. {form.cidade}/{form.estado}
          </p>
          <button type="button" onClick={onEdit} aria-label="Mudar os dados e o endereço" className={`${link} -mt-2`}>Mudar</button>
        </div>
        <div className="py-2.5" aria-live="polite">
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

      <div className="mt-3.5 space-y-2.5 lg:mt-5">
        {payButton("pix", <QrCode className="h-7 w-7 shrink-0" strokeWidth={1.7} aria-hidden="true" />, "Pix", pixDetail, "bg-primary text-primary-foreground hover:bg-gold-light")}
        {payButton("card", <CreditCard className="h-7 w-7 shrink-0" strokeWidth={1.7} aria-hidden="true" />, wallet ? `Cartão ou ${wallet}` : "Cartão de crédito", shippingText(offers.card.option) || "crédito", "bg-plum text-cream-100 hover:bg-brown-dark")}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-5">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-body text-[15px] font-semibold text-gold-ink">
          <input type="checkbox" checked={form.presente} onChange={(event) => update({ presente: event.target.checked })} className="h-5 w-5 accent-[hsl(var(--primary))]" /> É presente
        </label>
        {onCoupon && <button type="button" onClick={onCoupon} className={link}>Tenho um cupom</button>}
      </div>
      {form.presente && <Textarea aria-label="Mensagem do cartão" placeholder="Mensagem do cartão, se quiser" rows={2} maxLength={300} value={form.mensagemPresente} onChange={(event) => update({ mensagemPresente: event.target.value })} className="resize-none px-4 py-2.5 font-body text-base md:text-base" />}
      <p className="mt-1.5 flex items-center gap-2 font-body text-[0.875rem] leading-snug text-brown"><Lock className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" /> Pagamento seguro, processado pelo Stripe.</p>
    </StepFrame>
  );
};

/** What is being paid: the packs, whole, and the names. */
const OrderLine = ({ items }: { items: CartItem[] }) => {
  const [first] = items;
  const grind = grindFromParam(first?.moagem ?? null);
  const name = first?.peso ? `${coffeeName(first.nome)} ${weightLabel(first.peso)}` : first?.nome;
  const packs = items.reduce((sum, item) => sum + item.quantidade, 0);
  return (
    <div className="flex items-center gap-3 pb-2.5">
      <span className="flex shrink-0 -space-x-3">
        {items.slice(0, 3).map((item) => <span key={`${item.produtoId}-${item.varianteId}`} className={cn("block h-14 w-12 rounded-xl p-1 ring-2 ring-background", TONES[packArt(item.slug)?.ground ?? "plum"].ground)}><PackPhoto slug={item.slug} photo={item.imagemUrl} sizes="3rem" /></span>)}
      </span>
      <p className="min-w-0 flex-1 text-[15px] leading-snug text-brown">
        <strong className="block truncate text-base font-semibold text-brown-dark">{items.length === 1 ? name : items.map((item) => `${item.quantidade} ${coffeeName(item.nome)}`).join(", ")}</strong>
        {packs} {packs === 1 ? "pacote" : "pacotes"}{items.length === 1 && grind ? `, ${grind === "graos" ? "em grãos" : `moagem ${GRIND_LABELS[grind].toLowerCase()}`}` : ""}
      </p>
    </div>
  );
};

export default PayStep;
