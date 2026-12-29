import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { EMPTY_FORM, type CheckoutForm, type UpdateForm } from "@/components/checkout/types";
import LivePack from "@/components/motion/LivePack";
import { useTurnedStep } from "@/components/motion/useTurnedStep";
import PackPhoto from "@/components/product/PackPhoto";
import PackStage from "@/components/stage/PackStage";
import StageSet from "@/components/stage/StageSet";
import { ON_SET, hasSet } from "@/lib/sets";
import { Button } from "@/components/ui/button";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useProductChoice, type ProductWithVariants } from "@/hooks/useProductChoice";
import { useProdutoBySlug } from "@/hooks/useProdutos";
import type { QuickBuyStep, useQuickBuy } from "@/hooks/useQuickBuy";
import { useQuickPurchase, type AppliedCoupon } from "@/hooks/useQuickPurchase";
import type { CouponPreview } from "@/hooks/useShippingQuote";
import { coffeeName } from "@/lib/catalog";
import { recallCep } from "@/lib/cepMemory";
import { land, takeOff } from "@/lib/flight";
import { loadSavedCustomer } from "@/lib/checkoutPrefill";
import { forgetCustomer, isRememberedHere, recallCustomer } from "@/lib/customerMemory";
import { weightLabel } from "@/lib/grind";
import { maskCep } from "@/lib/masks";
import { listNotes } from "@/lib/notes";
import { forgetPix } from "@/lib/openPix";
import { packArt } from "@/lib/packArt";
import { CART_SLUG, type QuickBuyRequest } from "@/lib/quickBuy";
import { TONES } from "@/lib/tones";
import { addressSchema, customerSchema, fieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";
import CardPayment from "./CardPayment";
import ChooseStep from "./ChooseStep";
import PayStep from "./PayStep";
import PixPayment from "./PixPayment";
import WhereStep, { WhoStep } from "./WhereStep";

const TITLES = ["Seu café", "Para onde vai?", "Quem recebe?", "Como quer pagar?"] as const;
const [CHOOSE, WHERE, WHO, PAY] = [0, 1, 2, 3] as const;
/** What the customer counts: the coffee, the delivery, the payment. The delivery has two short screens instead of a long one. */
const PARTS = ["Café", "Entrega", "Pagamento"] as const;
const PART_OF = [0, 1, 1, 2] as const;
const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors";

interface QuickBuySheetProps {
  request: NonNullable<ReturnType<typeof useQuickBuy>["request"]>;
  open: boolean;
  quickBuy: ReturnType<typeof useQuickBuy>;
}

const firstForm = (ownerId?: string): CheckoutForm => ({
  ...EMPTY_FORM,
  cep: ownerId ? "" : maskCep(recallCep()),
  ...recallCustomer(ownerId),
});

/** The pack of this purchase, where it is now: on its stage, or beside the title after the first step of the phone. */
const packOnScreen = () => Array.from(document.querySelectorAll("[data-purchase-pack]")).find((place) => place.getBoundingClientRect().width > 0);

/** The purchase in three parts, over any page: the coffee, the delivery, the payment. */
const QuickBuySheet = (props: QuickBuySheetProps) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  // Remount the entire draft, including shipping and payment, if the account changes.
  return <SessionSheet key={user?.id ?? "guest"} {...props} user={user} />;
};

const SessionSheet = ({ request, open, quickBuy: asked, user }: QuickBuySheetProps & { user: ReturnType<typeof useAuth>["user"] }) => {
  const shown = useTurnedStep(asked.step, open);
  const quickBuy = useMemo(() => ({ ...asked, step: shown }), [asked, shown]);
  const { data: product, isLoading } = useProdutoBySlug(request.slug === CART_SLUG ? "" : request.slug);
  const [form, setForm] = useState(() => firstForm(user?.id));

  // What the customer typed before the account answered wins over what is saved there.
  useEffect(() => {
    if (!user) return;
    let active = true;
    loadSavedCustomer(user)
      .then((saved) => { if (active) setForm((current) => ({ ...current, ...saved, ...Object.fromEntries(Object.entries(current).filter(([key, value]) => value !== EMPTY_FORM[key as keyof CheckoutForm])) })); })
      .catch((error: unknown) => console.error("[compra rápida] dados salvos", error));
    return () => { active = false; };
  }, [user]);

  const fromCart = request.slug === CART_SLUG;
  const step = product || fromCart ? quickBuy.step : CHOOSE;
  const choosing = step === CHOOSE && !fromCart;
  const art = product ? packArt(product.slug) : null;
  const color = fromCart ? "plum" : art?.ground ?? "plum";
  const tone = fromCart || !hasSet(color) ? TONES[color] : { ...TONES[color], ...ON_SET };
  const place = useRef<HTMLDivElement>(null);
  // The same place again, for the pack in three dimensions that the choice below puts there.
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const [details, setDetails] = useState<HTMLElement | null>(null);
  const ready = open && choosing && Boolean(product);
  // The pack that was touched flies into the window.
  useLayoutEffect(() => { if (ready) land(place.current, place.current?.closest('[role="dialog"]') ?? null); }, [ready, request.slug]);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) quickBuy.close(); }}>
      <Dialog.Portal>
        {/* WHY no blur on the iPhone: Safari drops it while a step moves, and the page behind would jump from soft to sharp and back. */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/60 backdrop-blur-[2px] supports-[-webkit-touch-callout:none]:bg-scrim/80 supports-[-webkit-touch-callout:none]:backdrop-blur-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => event.preventDefault()}
          data-sheet
          // On the phone nothing is cut at its edge: the pack is taller than the window.
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[min(96dvh,calc(100dvh-2.25rem))] flex-col rounded-t-[1.75rem] lg:max-h-none lg:overflow-hidden bg-background shadow-2xl outline-none duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom motion-reduce:animate-none lg:inset-0 lg:m-auto lg:grid lg:h-[min(46rem,92dvh)] lg:w-[62rem] lg:max-w-[94vw] lg:grid-cols-[24rem_1fr] lg:rounded-[1.75rem] lg:data-[state=closed]:slide-out-to-bottom-8 lg:data-[state=open]:slide-in-from-bottom-8 lg:data-[state=closed]:fade-out-0 lg:data-[state=open]:fade-in-0"
        >
          {/* The coffee, whole, in its corner of the café. After the first step the phone keeps the room for the fields, and the pack goes to the side of the title. */}
          <div data-stage className={cn("relative z-[1] grid h-[clamp(8.5rem,28dvh,16rem)] shrink-0 grid-cols-[50%_1fr] items-stretch gap-2 rounded-t-[1.75rem] px-3 lg:flex lg:h-full lg:flex-col lg:rounded-none lg:p-8", tone.ground, tone.text, !choosing && "max-lg:hidden")}>
            {!fromCart && <StageSet tone={color} />}
            {fromCart ? (
              <div className="flex h-full flex-col justify-center gap-4">
                <p className={cn("type-section", tone.title)}>Seu pedido</p>
                <CartPacks />
              </div>
            ) : product && (
              <>
                {/* What falls, jumps and rolls goes past the panel: over its top, and over the paper under it, away from the words. */}
                <div data-air="176" aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-[3.25rem] -top-10 lg:-right-48 lg:bottom-0 lg:top-0" />
                <div ref={place} data-tilt data-purchase-pack className="relative -mt-7 mb-3.5 min-h-0 lg:m-0 lg:h-0 lg:flex-1"><div ref={setStage} className="absolute inset-0"><LivePack slug={product.slug} photo={product.imagens?.[0]?.url} piece="scene" alt={product.imagens?.[0]?.alt_text || product.nome} eager sizes="(min-width: 1024px) 20rem, 46vw" className="lg:object-center" /></div></div>
                <div className="relative min-w-0 self-end pb-14 low:pb-9 lg:self-auto lg:pb-0"><div data-keep className="w-fit max-w-full">
                  <p className={cn("type-section !text-[clamp(1.6rem,8.6vw,2.5rem)] !leading-[0.95] lg:!text-[2.75rem]", tone.title)}>{coffeeName(product.nome)}</p>
                  <p ref={setDetails} className="mt-1.5 font-body text-base leading-snug lg:mt-2 lg:text-lg" />
                </div></div>
              </>
            )}
          </div>

          <div data-steps className="flex min-h-0 flex-1 flex-col lg:h-full">
            <div className={cn("z-10 flex items-center gap-2 px-3 pt-2 lg:static lg:px-8 lg:pt-6", choosing && "absolute inset-x-0 top-0 lg:relative")}>
              {!choosing && <button type="button" onClick={quickBuy.back} aria-label="Voltar um passo" className={cn(round, "text-brown-dark hover:bg-cream-300")}><ChevronLeft className="h-6 w-6" /></button>}
              <Dialog.Title className={cn("min-w-0 flex-1 type-sub text-plum lg:pl-2", choosing && "opacity-0 lg:opacity-100")}>{TITLES[step]}</Dialog.Title>
              {!choosing && product && <span data-purchase-pack className="block h-12 w-10 shrink-0 lg:hidden"><PackPhoto slug={product.slug} photo={product.imagens?.[0]?.url} sizes="3rem" /></span>}
              <button type="button" onClick={quickBuy.close} aria-label="Fechar a compra" className={cn(round, "text-brown-dark hover:bg-cream-300", choosing && "bg-background/90 lg:bg-transparent")}><X className="h-5 w-5" /></button>
            </div>
            <ol aria-label="Passos da compra" className="grid shrink-0 grid-cols-3 gap-1.5 px-5 pb-2.5 pt-2.5 lg:px-10 lg:pb-5">
              {PARTS.map((part, index) => <li key={part} aria-current={index === PART_OF[step] ? "step" : undefined} className={cn("h-1 rounded-full transition-colors duration-300", index <= PART_OF[step] ? "bg-marigold" : "bg-cream-500")}><span className="sr-only">{part}</span></li>)}
            </ol>
            {fromCart
              ? <CartPurchase open={open} quickBuy={quickBuy} form={form} setForm={setForm} ownerId={user?.id} />
              : product
                ? <CoffeePurchase key={`${request.slug}-${request.grind}-${request.weight}-${request.packs}`} product={product} stage={stage} details={details} request={request} open={open} quickBuy={quickBuy} form={form} setForm={setForm} ownerId={user?.id} />
                : isLoading ? <Waiting /> : <Missing onClose={quickBuy.close} />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/** The packs of the cart at the side, on the computer. */
const CartPacks = () => {
  const { items } = useCart();
  return (
    <ul className="space-y-3 font-body">
      {items.map((item) => (
        <li key={`${item.produtoId}-${item.varianteId}`} className={cn("flex items-center gap-4 rounded-2xl px-4 py-2 leading-tight", TONES[packArt(item.slug)?.ground ?? "marigold"].ground, TONES[packArt(item.slug)?.ground ?? "marigold"].text)}>
          <span className="block h-20 w-14 shrink-0"><PackPhoto slug={item.slug} photo={item.imagemUrl} sizes="4rem" /></span>
          <span><strong className="type-name block font-normal">{coffeeName(item.nome)}</strong><span className="mt-1 block text-base">{item.quantidade} {item.quantidade === 1 ? "pacote" : "pacotes"}</span></span>
        </li>
      ))}
    </ul>
  );
};

interface BuyerProps {
  open: boolean;
  quickBuy: ReturnType<typeof useQuickBuy>;
  form: CheckoutForm;
  setForm: React.Dispatch<React.SetStateAction<CheckoutForm>>;
  ownerId?: string;
}

/** One coffee: chosen here, paid in the next two steps. */
const CoffeePurchase = ({ product, stage, details, request, ...buyer }: BuyerProps & Pick<QuickBuySheetProps, "request"> & { product: ProductWithVariants; stage: HTMLElement | null; details: HTMLElement | null }) => {
  const { quickBuy, form } = buyer;
  const { addItem } = useCart();
  const choice = useProductChoice(product, request);
  // An old link can refer to a size that has since been removed for this grind.
  const requestedGrind = request.grind ?? choice.grind;
  if (request.weight != null && !product.variantes.some((v) => v.moagem === requestedGrind && v.peso === request.weight)) {
    return <Missing message="Este tamanho não está disponível para a moagem escolhida." onClose={quickBuy.close} />;
  }
  const size = choice.weight ? weightLabel(choice.weight) : product.nome.slice(coffeeName(product.nome).length).trim();
  const notes = product.notas_sensoriais?.length ? `notas de ${listNotes(product.notas_sensoriais)}` : "";
  const description = details && createPortal([size, notes].filter(Boolean).join(", "), details);
  if (!choice.available) return <>{description}<Missing soldOut onClose={quickBuy.close} /></>;

  const addToCart = () => { takeOff(packOnScreen(), product.slug); addItem(choice.item); quickBuy.close(); };
  // The stage stays built while the customer walks through the steps: coming back, the coffee is where it was.
  return (
    <>
      {description}
      {stage && createPortal(<PackStage slug={product.slug} packs={choice.quantity} grind={choice.grind} />, stage)}
      {quickBuy.step === CHOOSE
        ? <ChooseStep choice={choice} slug={product.slug} onNext={() => quickBuy.goTo(isComplete(form) ? PAY : WHERE)} onAddToCart={addToCart} />
        : <Payment {...buyer} items={[choice.item]} again={{ slug: product.slug, grind: choice.grind, weight: choice.weight, packs: choice.quantity }} onCoupon={addToCart} />}
    </>
  );
};

/** What is in the cart, with its coupon. */
const CartPurchase = (buyer: BuyerProps) => {
  const { items, cupom, cupomTipo, desconto, setCupom, setCupomTipo, setDesconto, openCart } = useCart();
  const { quickBuy, open } = buyer;
  const choosing = quickBuy.step === CHOOSE;

  // The first step of this purchase is the cart itself: going back there closes this window and opens it.
  useEffect(() => {
    if (!open || !choosing) return;
    quickBuy.close();
    openCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: once for each arrival at this step.
  }, [open, choosing]);

  if (items.length === 0) return <Missing empty onClose={quickBuy.close} />;
  if (choosing) return <Waiting />;
  const checkCoupon = (preview: CouponPreview) => {
    if (preview.valid) { setDesconto(preview.desconto); setCupomTipo(preview.tipo); return; }
    setCupom(null); setDesconto(0); setCupomTipo(null);
    toast.error("O cupom não vale mais para este carrinho e foi removido.");
  };
  return <Payment {...buyer} items={items} again={null} coupon={cupom ? { code: cupom, type: cupomTipo ?? "desconto", discount: desconto } : null} checkCoupon={checkCoupon} />;
};

interface PaymentProps extends BuyerProps {
  items: CartItem[];
  again: QuickBuyRequest | null;
  coupon?: AppliedCoupon | null;
  checkCoupon?: (preview: CouponPreview) => void;
  onCoupon?: () => void;
}

/** The address and the payment, the same for one coffee and for the cart. The money is paid here, without leaving the store. */
const Payment = ({ items, again, coupon, checkCoupon, onCoupon, open, quickBuy, form, setForm, ownerId }: PaymentProps) => {
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [remember, setRemember] = useState(() => isRememberedHere(ownerId));
  /** Decided once: the summary must not appear in the middle of the typing. "Mudar" opens the fields again. */
  const [known, setKnown] = useState(() => contactSchema.safeParse(form).success && addressSchema.safeParse(form).success);
  const body = useRef<HTMLDivElement>(null);

  const update: UpdateForm = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))));
  };

  // A step kept in the history of a page that was reloaded without the data goes back to where the data is asked.
  const wanted = quickBuy.step;
  const step: QuickBuyStep = wanted === PAY && !isComplete(form) ? WHERE : wanted === WHO && Object.keys(addressErrors(form)).length > 0 ? WHERE : wanted;
  const purchase = useQuickPurchase({ ownerId, items, coupon, onCoupon: checkCoupon, again, form, update, quoting: open, remember });
  const { open: opened, leavePayment } = purchase;

  useEffect(() => { body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [errors]);
  // Back to the address: the payment that was open no longer matches what will be paid.
  useEffect(() => { if (step !== PAY && opened) leavePayment(); }, [step, opened, leavePayment]);

  const next = () => {
    const found = step === WHO ? customerErrors(form) : known ? missingFields(form) : addressErrors(form);
    setErrors(found);
    if (Object.keys(found).length === 0) quickBuy.goTo(step === WHERE && !known ? WHO : PAY);
  };

  if (step === PAY && opened) {
    const paid = () => { forgetPix(); navigate(`/pagamento-sucesso?pedido=${opened.orderId}`, { replace: true }); };
    const over = () => { forgetPix(); leavePayment(); };
    return opened.payment.kind === "pix"
      ? <PixPayment pix={opened.payment} orderId={opened.orderId} total={opened.total} onPaid={paid} onOver={over} />
      : <CardPayment card={opened.payment} total={opened.total} onPaid={paid} onOutside={() => { leavePayment(); void purchase.pay("card", false); }} />;
  }

  return (
    <div ref={body} key={step} className="step-enters flex min-h-0 flex-1 flex-col">
      {step === WHERE && (
        <WhereStep known={known} onChangeKnown={() => setKnown(false)} form={form} errors={errors} update={update} signedIn={Boolean(ownerId)} remember={remember} onRemember={setRemember} onNext={next}
          onForget={() => { forgetCustomer(ownerId); setRemember(false); setForm(EMPTY_FORM); }} />
      )}
      {step === WHO && <WhoStep form={form} errors={errors} update={update} onNext={next} />}
      {step === PAY && <PayStep items={items} form={form} update={update} offers={purchase.offers} paying={purchase.paying} onShipping={purchase.chooseShipping} onEdit={() => { setKnown(false); quickBuy.goTo(WHERE); }} onPay={(method) => void purchase.pay(method)} onCoupon={onCoupon} />}
    </div>
  );
};

const isComplete = (form: CheckoutForm) => Object.keys(missingFields(form)).length === 0;

const contactSchema = customerSchema.omit({ cpf: true });
/** What is missing, with the reason under each field. */
function addressErrors(form: CheckoutForm): Record<string, string> {
  const address = addressSchema.safeParse(form);
  return address.success === false ? fieldErrors(address.error) : {};
}
function customerErrors(form: CheckoutForm): Record<string, string> {
  const customer = customerSchema.safeParse(form);
  return customer.success === false ? fieldErrors(customer.error) : {};
}
const missingFields = (form: CheckoutForm) => ({ ...addressErrors(form), ...customerErrors(form) });

const Waiting = () => (
  <div className="space-y-3 px-5 pb-8 lg:px-10" role="status" aria-label="Carregando o café">
    {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-cream-300" />)}
  </div>
);

const Missing = ({ soldOut = false, empty = false, message, onClose }: { soldOut?: boolean; empty?: boolean; message?: string; onClose: () => void }) => (
  <div className="px-5 pb-10 font-body lg:px-10">
    <p className="text-lg leading-snug text-brown">{message ?? (empty ? "Seu carrinho está vazio. Escolha um café e volte aqui." : soldOut ? "Este café acabou agora. Os outros estão na loja." : "Este café saiu da loja. Os que temos hoje estão na página de cafés.")}</p>
    <Button type="button" className="mt-5 w-full" onClick={onClose}>Voltar para a loja</Button>
  </div>
);

export default QuickBuySheet;
