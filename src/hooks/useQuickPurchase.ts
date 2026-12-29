import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { shippingSelection, type CheckoutForm, type UpdateForm } from "@/components/checkout/types";
import type { PayMethod, PayOffer } from "@/components/quickbuy/PayStep";
import type { CartItem } from "@/contexts/CartContext";
import { productQuery } from "@/hooks/useProdutos";
import { useShippingQuote, type CouponPreview } from "@/hooks/useShippingQuote";
import { trackBeginCheckout } from "@/lib/analytics";
import { rememberCep } from "@/lib/cepMemory";
import { requestPayment, type CardInside, type PixInside } from "@/lib/checkoutPayment";
import { saveAddress } from "@/lib/checkoutPrefill";
import { forgetCustomer, rememberCustomer } from "@/lib/customerMemory";
import { serverReason } from "@/lib/functionError";
import { effectivePrice, formatBRL, roundMoney } from "@/lib/money";
import { keepPix, pixOf } from "@/lib/openPix";
import { keepQuickOrder, type QuickBuyRequest } from "@/lib/quickBuy";
import { checkoutTotals } from "../../supabase/functions/_shared/checkoutAmounts";

const nothing = () => {};

export interface AppliedCoupon { code: string; type: "desconto" | "frete_gratis"; discount: number }
/** The payment opened inside the store, waiting for the customer. */
export interface OpenPayment { payment: PixInside | CardInside; orderId: string; method: PayMethod; total: number }

interface QuickPurchase {
  ownerId?: string;
  items: CartItem[];
  /** Applied in the cart; the quick purchase of one coffee has none. */
  coupon?: AppliedCoupon | null;
  onCoupon?: (preview: CouponPreview) => void;
  /** Purchase that opens again if the payment does not pass. Null when it came from the cart, which keeps itself. */
  again: QuickBuyRequest | null;
  form: CheckoutForm;
  update: UpdateForm;
  /** The carriers are asked as soon as the address is known, while the customer still types the name. */
  quoting: boolean;
  remember: boolean;
}

/** Shipping and total of each way of paying, and the payment itself. The server checks all of it again. */
export function useQuickPurchase({ ownerId, items, coupon = null, onCoupon = nothing, again, form, update, quoting, remember }: QuickPurchase) {
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const queries = useQueryClient();
  const [paying, setPaying] = useState<PayMethod | null>(null);
  const [open, setOpen] = useState<OpenPayment | null>(null);
  const subtotal = safely(() => roundMoney(items.reduce((sum, item) => sum + effectivePrice(item.preco, item.precoPromocional) * item.quantidade, 0)));
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;

  const question = { enabled: quoting && Number.isFinite(subtotal), cep: form.cep, state: form.estado, items, subtotal, coupon: coupon?.code ?? null, onQuote: nothing };
  // Either quote can arrive first. Its coupon must reach the cart before that payment is offered.
  const card = useShippingQuote({ ...question, onCoupon, paymentMethod: "card" });
  const pix = useShippingQuote({ ...question, onCoupon, paymentMethod: "pix" });

  const offerOf = (method: PayMethod): PayOffer => {
    const quote = method === "pix" ? pix : card;
    const chosen = quote.fresh ? quote.options.find((o) => String(o.id) === form.frete) ?? quote.options[0] ?? null : null;
    const option = chosen && coupon?.type === "frete_gratis" ? { ...chosen, price: 0, free: true } : chosen;
    return { quote, option, total: option ? checkoutTotals(subtotal, discount, option.price, method === "pix").total : null };
  };
  const offers = { card: offerOf("card"), pix: offerOf("pix") };

  // Coming back from the payment page with the browser's back button: the page is the same, the button is free again.
  useEffect(() => {
    const free = (event: PageTransitionEvent) => { if (event.persisted) setPaying(null); };
    window.addEventListener("pageshow", free);
    return () => window.removeEventListener("pageshow", free);
  }, []);

  /** `inside` false asks for the page of Stripe, the way out when the fields of the card do not open here. */
  const pay = async (method: PayMethod, inside = true) => {
    const { option, total } = offers[method];
    if (paying || !option || total === null) return;
    const order = { ...form, ...shippingSelection(option), metodoPagamento: method };
    const purchase = JSON.stringify([ownerId ?? null, items.map((item) => [item.produtoId, item.varianteId, item.quantidade]), order, coupon?.code ?? null, total]);
    const made = method === "pix" && inside ? pixOf(purchase) : null;
    if (made) { setOpen({ ...made, method, total }); return; }
    setPaying(method);
    try {
      trackBeginCheckout(total, items.map((item) => ({ id: item.produtoId, name: item.nome, price: item.precoPromocional ?? item.preco, quantity: item.quantidade })));
      const answer = await requestPayment({ items, form: order, coupon: coupon?.code ?? null, total, inside });
      if (!active.current) return;
      if (answer.status === "changed") {
        toast.error(`O total confirmado é ${formatBRL(answer.total)}. Confira antes de pagar.`);
        await Promise.all(items.map((item) => queries.invalidateQueries({ queryKey: productQuery(item.slug).queryKey })));
        if (!active.current) return;
        card.refresh();
        pix.refresh();
        setPaying(null);
        return;
      }
      if (answer.orderId && again) keepQuickOrder(answer.orderId, again);
      if (remember) rememberCustomer(order, "device", ownerId);
      else forgetCustomer(ownerId);
      rememberCustomer(order, "visit", ownerId);
      if (!ownerId) rememberCep(order.cep.replace(/\D/g, ""));
      if (ownerId) await saveAddress(ownerId, order);
      if (!active.current) return;
      if (answer.status === "inside") {
        if (answer.payment.kind === "pix") keepPix(purchase, { payment: answer.payment, orderId: answer.orderId });
        setOpen({ payment: answer.payment, orderId: answer.orderId, method, total });
        setPaying(null);
        return;
      }
      window.location.href = answer.url;
      // The button stays busy until the payment page takes the place of this one.
    } catch (cause: unknown) {
      if (!active.current) return;
      console.error("[compra rápida] pagamento", cause);
      const message = await serverReason(cause, "O pagamento não abriu. Tente de novo ou fale com a gente no WhatsApp.");
      if (!active.current) return;
      toast.error(message);
      setPaying(null);
    }
  };

  return { subtotal, offers, paying, pay, open, leavePayment: () => setOpen(null), chooseShipping: (frete: string) => update({ frete }) };
}

function safely(read: () => number): number {
  try { return read(); } catch { return NaN; } // A wrong price in the catalogue: nothing is quoted or charged.
}
