import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { shippingSelection, type CheckoutForm, type UpdateForm } from "@/components/checkout/types";
import type { PayMethod, PayOffer } from "@/components/quickbuy/PayStep";
import type { CartItem } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { productQuery } from "@/hooks/useProdutos";
import { useShippingQuote } from "@/hooks/useShippingQuote";
import { trackBeginCheckout } from "@/lib/analytics";
import { rememberCep } from "@/lib/cepMemory";
import { requestPayment } from "@/lib/checkoutPayment";
import { saveAddress } from "@/lib/checkoutPrefill";
import { forgetCustomer, rememberCustomer } from "@/lib/customerMemory";
import { serverReason } from "@/lib/functionError";
import { effectivePrice, formatBRL, roundMoney } from "@/lib/money";
import { keepQuickOrder, type QuickBuyRequest } from "@/lib/quickBuy";
import { checkoutTotals } from "../../supabase/functions/_shared/checkoutAmounts";

const nothing = () => {};

interface QuickPurchase {
  item: CartItem;
  form: CheckoutForm;
  update: UpdateForm;
  /** The carriers are asked as soon as the address is known, while the customer still types the name. */
  quoting: boolean;
  remember: boolean;
}

/** Shipping and total of each way of paying, and the payment itself. The server checks all of it again. */
export function useQuickPurchase({ item, form, update, quoting, remember }: QuickPurchase) {
  const { user } = useAuth();
  const queries = useQueryClient();
  const [paying, setPaying] = useState<PayMethod | null>(null);
  const items = [item];
  const subtotal = safely(() => roundMoney(effectivePrice(item.preco, item.precoPromocional) * item.quantidade));

  const question = { enabled: quoting && Number.isFinite(subtotal), cep: form.cep, state: form.estado, items, subtotal, coupon: null, onQuote: nothing, onCoupon: nothing };
  const card = useShippingQuote({ ...question, paymentMethod: "card" });
  const pix = useShippingQuote({ ...question, paymentMethod: "pix" });

  const offerOf = (method: PayMethod): PayOffer => {
    const quote = method === "pix" ? pix : card;
    const option = quote.fresh ? quote.options.find((o) => String(o.id) === form.frete) ?? quote.options[0] ?? null : null;
    return { quote, option, total: option ? checkoutTotals(subtotal, 0, option.price, method === "pix").total : null };
  };
  const offers = { card: offerOf("card"), pix: offerOf("pix") };

  // Coming back from the payment page with the browser's back button: the page is the same, the button is free again.
  useEffect(() => {
    const free = (event: PageTransitionEvent) => { if (event.persisted) setPaying(null); };
    window.addEventListener("pageshow", free);
    return () => window.removeEventListener("pageshow", free);
  }, []);

  const pay = async (method: PayMethod) => {
    const { option, total } = offers[method];
    if (paying || !option || total === null) return;
    setPaying(method);
    const order = { ...form, ...shippingSelection(option), metodoPagamento: method };
    const request: QuickBuyRequest = { slug: item.slug, grind: item.moagem as QuickBuyRequest["grind"], packs: item.quantidade };
    try {
      trackBeginCheckout(total, [{ id: item.produtoId, name: item.nome, price: item.precoPromocional ?? item.preco, quantity: item.quantidade }]);
      const payment = await requestPayment({ items, form: order, coupon: null, total });
      if (payment.status === "changed") {
        toast.error(`O total confirmado é ${formatBRL(payment.total)}. Confira antes de pagar.`);
        await queries.invalidateQueries({ queryKey: productQuery(item.slug).queryKey });
        card.refresh();
        pix.refresh();
        setPaying(null);
        return;
      }
      if (payment.orderId) keepQuickOrder(payment.orderId, request);
      if (remember) rememberCustomer(order, "device");
      else forgetCustomer();
      rememberCustomer(order, "visit");
      rememberCep(order.cep.replace(/\D/g, ""));
      if (user) await saveAddress(user.id, order);
      window.location.href = payment.url;
      // The button stays busy until the payment page takes the place of this one.
    } catch (cause: unknown) {
      console.error("[compra rápida] pagamento", cause);
      toast.error(await serverReason(cause, "O pagamento não abriu. Tente de novo ou fale com a gente no WhatsApp."));
      setPaying(null);
    }
  };

  return { offers, paying, pay, chooseShipping: (frete: string) => update({ frete }) };
}

function safely(read: () => number): number {
  try { return read(); } catch { return NaN; } // A wrong price in the catalogue: nothing is quoted or charged.
}
