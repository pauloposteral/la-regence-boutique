import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import CustomerStep from "@/components/checkout/CustomerStep";
import DeliveryStep from "@/components/checkout/DeliveryStep";
import OrderSummary from "@/components/checkout/OrderSummary";
import PaymentStep from "@/components/checkout/PaymentStep";
import { EMPTY_FORM, shippingSelection, type CheckoutForm, type ShippingOption, type UpdateForm } from "@/components/checkout/types";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import Notice from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useShippingQuote, type CouponPreview } from "@/hooks/useShippingQuote";
import { trackBeginCheckout } from "@/lib/analytics";
import { recallCep } from "@/lib/cepMemory";
import { requestPayment } from "@/lib/checkoutPayment";
import { loadSavedCustomer, saveAddress } from "@/lib/checkoutPrefill";
import { serverReason } from "@/lib/functionError";
import { maskCep } from "@/lib/masks";
import { formatBRL } from "@/lib/money";
import { addressSchema, customerSchema, fieldErrors } from "@/lib/validation";
import { checkoutTotals } from "../../supabase/functions/_shared/checkoutAmounts";

const STEPS = ["Dados", "Entrega", "Pagamento"] as const;
const [CUSTOMER, DELIVERY, PAYMENT] = [0, 1, 2];

const CheckoutPage = () => {
  const { items, subtotal, desconto, cupom, cupomTipo, setDesconto, setCupom, setCupomTipo, validatePricesNow } = useCart();
  const { user } = useAuth();
  const [step, setStep] = useState(CUSTOMER);
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const update: UpdateForm = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))));
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadSavedCustomer(user)
      .then((saved) => { if (active) setForm((current) => ({ ...current, ...saved, ...typedFields(current) })); })
      .catch((error: unknown) => console.error("[checkout] dados salvos", error));
    return () => { active = false; };
  }, [user]);

  const keepShippingChoice = (options: ShippingOption[]) =>
    // Same service with its new price when it is still offered, otherwise the first one.
    setForm((current) => ({ ...current, ...shippingSelection(options.find((option) => String(option.id) === current.frete) ?? options[0]) }));

  const applyCoupon = (coupon: CouponPreview) => {
    if (coupon.valid) { setDesconto(coupon.desconto); setCupomTipo(coupon.tipo); return; }
    setCupom(null); setDesconto(0); setCupomTipo(null);
    toast.error("O cupom não vale mais para este carrinho e foi removido.");
  };

  const quote = useShippingQuote({
    enabled: step >= DELIVERY, cep: form.cep, state: form.estado, items, subtotal, coupon: cupom,
    paymentMethod: form.metodoPagamento, onQuote: keepShippingChoice, onCoupon: applyCoupon,
  });

  const freeShippingCoupon = cupomTipo === "frete_gratis";
  const shipping = freeShippingCoupon ? 0 : form.fretePreco;
  const validAmounts = [subtotal, desconto, shipping].every((value) => Number.isFinite(value) && value >= 0) && desconto <= subtotal;
  const totals = validAmounts ? checkoutTotals(subtotal, desconto, shipping, form.metodoPagamento === "pix") : null;
  const total = totals?.total ?? NaN;
  const pixDiscount = totals?.pixDiscount ?? 0;
  const shippingReady = quote.fresh && Boolean(form.frete);

  const goTo = (next: number) => {
    setErrors({});
    // The CEP already typed on the coffee page. Only on an empty form: a saved address wins.
    if (next === DELIVERY && !form.cep && !form.logradouro && recallCep()) update({ cep: maskCep(recallCep()) });
    setStep(next);
    top.current?.scrollIntoView?.({ block: "start" });
  };

  const next = () => {
    const result = step === CUSTOMER ? customerSchema.safeParse(form) : addressSchema.safeParse(form);
    if (result.success === false) {
      const found = fieldErrors(result.error);
      setErrors(found);
      document.getElementById(`checkout-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (step === DELIVERY && !shippingReady) {
      toast.error(quote.loading ? "Aguarde o cálculo do frete." : "Escolha a forma de envio.");
      return;
    }
    goTo(step + 1);
  };

  const pay = async () => {
    if (submitting) return;
    if (!totals) { toast.error("Valores inválidos. Revise o carrinho antes de pagar."); return; }
    if (!shippingReady) { toast.error("Aguarde o frete atualizado antes de pagar."); return; }
    setSubmitting(true);
    try {
      trackBeginCheckout(total, items.map((item) => ({ id: item.produtoId, name: item.nome, price: item.precoPromocional ?? item.preco, quantity: item.quantidade })));
      // Fresh prices right before charging: a change has to be seen by the customer first.
      if (await validatePricesNow()) { toast.info("Os preços do carrinho mudaram. Confira antes de continuar."); return; }
      const payment = await requestPayment({ items, form, coupon: cupom, total });
      if (payment.status === "changed") {
        toast.error(`O total confirmado é ${formatBRL(payment.total)}. Confira os valores e o frete antes de pagar.`);
        quote.refresh();
        goTo(DELIVERY);
        return;
      }
      if (user) await saveAddress(user.id, form);
      window.location.href = payment.url;
    } catch (cause: unknown) {
      console.error("[checkout] pagamento", cause);
      toast.error(await serverReason(cause, "O pagamento não abriu. Tente de novo ou fale com a gente no WhatsApp."));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <Layout>
        <SEOHead title="Finalizar compra" noIndex />
        <Notice pose="ouvir" title="Seu carrinho está vazio" actions={<Button asChild size="lg"><Link to="/cafes">Ver os cafés</Link></Button>}>
          <p>Escolha um café e volte aqui para fechar o pedido.</p>
        </Notice>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title="Finalizar compra" noIndex />
      <div ref={top} className="mx-auto max-w-[90rem] px-5 scroll-mt-24 pb-12 pt-6 lg:px-[4.5vw] lg:pb-24 lg:pt-14">
        <h1 className="font-display text-[2.5rem] leading-none text-brown-dark lg:text-6xl">Finalizar compra</h1>
        <ol className="mt-5 grid max-w-xl grid-cols-3 gap-2 lg:mt-8">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <button type="button" disabled={index >= step} onClick={() => goTo(index)}
                className={`min-h-11 w-full border-t-[3px] pt-2 text-left font-body text-base ${index <= step ? "border-gold" : "border-cream-500"} ${index === step ? "font-semibold text-brown-dark" : index < step ? "text-gold-ink underline underline-offset-4" : "text-muted-foreground"}`}>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-5 grid items-start gap-7 lg:mt-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (step === PAYMENT) void pay(); else next(); }} className="min-w-0">
            {step === CUSTOMER && <CustomerStep form={form} errors={errors} update={update} signedIn={Boolean(user)} />}
            {step === DELIVERY && <DeliveryStep form={form} errors={errors} update={update} quote={quote} />}
            {step === PAYMENT && <PaymentStep form={form} update={update} pixDiscount={pixDiscount} onEdit={goTo} />}
            {step === PAYMENT && quote.error && (
              <div role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                <p className="font-body text-base text-destructive">{quote.error}</p>
                <Button type="button" variant="outline" className="mt-3" onClick={quote.refresh}>Calcular de novo</Button>
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              {step === CUSTOMER
                ? <Button asChild variant="ghost"><Link to="/cafes"><ChevronLeft /> Ver mais cafés</Link></Button>
                : <Button type="button" variant="ghost" onClick={() => goTo(step - 1)}><ChevronLeft /> Voltar</Button>}
              <Button type="submit" size="lg" disabled={submitting || (step === PAYMENT && !shippingReady)} className="px-8">
                {step !== PAYMENT ? <>Continuar <ArrowRight /></>
                  : submitting ? <><Loader2 className="animate-spin" /> Abrindo o pagamento…</>
                  : quote.loading ? <><Loader2 className="animate-spin" /> Atualizando o frete…</>
                  : <><Lock /> Pagar {formatBRL(total)}</>}
              </Button>
            </div>
          </form>

          <OrderSummary items={items} subtotal={subtotal} discount={desconto} coupon={cupom} freeShippingCoupon={freeShippingCoupon}
            shipping={freeShippingCoupon ? 0 : shippingReady ? form.fretePreco : null} pixDiscount={pixDiscount} total={total} />
        </div>
      </div>
    </Layout>
  );
};

/** What the customer typed before the saved data arrived wins over the saved data. */
function typedFields(form: CheckoutForm): Partial<CheckoutForm> {
  return Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== EMPTY_FORM[key as keyof CheckoutForm])) as Partial<CheckoutForm>;
}

export default CheckoutPage;
