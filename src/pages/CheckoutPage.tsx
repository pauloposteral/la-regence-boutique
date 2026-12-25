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
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useShippingQuote, type CouponPreview } from "@/hooks/useShippingQuote";
import { supabase } from "@/integrations/supabase/client";
import { trackBeginCheckout } from "@/lib/analytics";
import { loadSavedCustomer, saveAddress } from "@/lib/checkoutPrefill";
import { errorBody, serverReason } from "@/lib/functionError";
import { formatBRL, moneyValue } from "@/lib/money";
import { addressSchema, customerSchema, fieldErrors } from "@/lib/validation";
import { amountCents, checkoutTotals } from "../../supabase/functions/_shared/checkoutAmounts";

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
      // The server recalculates everything. It only receives the items, the coupon CODE and the
      // total shown here, which serves to detect a difference and is never charged.
      const { data, error } = await supabase.functions.invoke("create-checkout-payment", {
        body: { items, form, cupomCodigo: cupom, metodoPagamento: form.metodoPagamento, freteServicoId: form.frete, idempotencyKey: crypto.randomUUID(), expectedTotal: total },
      });
      const drift = await readTotalDrift(error);
      if (drift != null) {
        toast.error(`O total confirmado é ${formatBRL(drift)}. Confira os valores e o frete antes de pagar.`);
        quote.refresh();
        goTo(DELIVERY);
        return;
      }
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error("A página de pagamento não abriu.");
      const confirmed = moneyValue(data.validated?.total);
      if (amountCents(confirmed) !== amountCents(total)) {
        toast.error(`O total confirmado é ${formatBRL(confirmed)}. Confira os valores e o frete antes de pagar.`);
        return;
      }
      if (user) await saveAddress(user.id, form);
      window.location.href = data.url;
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
        <div className="container mx-auto flex flex-col items-center px-5 py-20 text-center">
          <TiaoPose pose="ouvir" size={136} />
          <h1 className="mt-5 font-display text-3xl font-semibold text-brown-dark">Seu carrinho está vazio</h1>
          <p className="mt-2 font-body text-base text-brown">Escolha um café e volte aqui para fechar o pedido.</p>
          <Button asChild size="lg" className="mt-7 min-h-[3.25rem] bg-gold px-8 text-base font-semibold text-brown-deep hover:bg-gold-light"><Link to="/cafes">Ver os cafés</Link></Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title="Finalizar compra" noIndex />
      <div ref={top} className="container mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 pt-8 lg:px-8 lg:pt-12">
        <h1 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Finalizar compra</h1>
        <ol className="mt-6 grid max-w-xl grid-cols-3 gap-2">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <button type="button" disabled={index >= step} onClick={() => goTo(index)}
                className={`min-h-11 w-full border-t-4 pt-2 text-left font-body text-[15px] ${index <= step ? "border-gold" : "border-cream-400"} ${index === step ? "font-semibold text-brown-dark" : index < step ? "text-gold-ink underline underline-offset-4" : "text-muted-foreground"}`}>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12">
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (step === PAYMENT) void pay(); else next(); }} className="rounded-2xl border border-cream-400 bg-card p-5 sm:p-8">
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
                ? <Button asChild variant="ghost" className="min-h-12 text-base"><Link to="/cafes"><ChevronLeft /> Ver mais cafés</Link></Button>
                : <Button type="button" variant="ghost" className="min-h-12 text-base" onClick={() => goTo(step - 1)}><ChevronLeft /> Voltar</Button>}
              <Button type="submit" size="lg" disabled={submitting || (step === PAYMENT && !shippingReady)} className="min-h-[3.25rem] bg-gold px-8 text-base font-semibold text-brown-deep hover:bg-gold-light">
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

/** Reads the server's 409 total_drift response (thrown by functions.invoke as an HTTP error). */
async function readTotalDrift(error: unknown): Promise<number | null> {
  const failure = await errorBody(error);
  if (failure?.status !== 409 || failure.body.code !== "total_drift") return null;
  return moneyValue((failure.body.validated as { total?: unknown } | undefined)?.total);
}

export default CheckoutPage;
