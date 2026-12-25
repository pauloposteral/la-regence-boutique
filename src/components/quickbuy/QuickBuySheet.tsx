import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { EMPTY_FORM, type CheckoutForm, type UpdateForm } from "@/components/checkout/types";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useProductChoice, type ProductWithVariants } from "@/hooks/useProductChoice";
import { useProdutoBySlug } from "@/hooks/useProdutos";
import type { QuickBuyStep, useQuickBuy } from "@/hooks/useQuickBuy";
import { useQuickPurchase } from "@/hooks/useQuickPurchase";
import { coffeeName } from "@/lib/catalog";
import { recallCep } from "@/lib/cepMemory";
import { loadSavedCustomer } from "@/lib/checkoutPrefill";
import { forgetCustomer, isRememberedHere, recallCustomer } from "@/lib/customerMemory";
import type { Grind } from "@/lib/grind";
import { maskCep } from "@/lib/masks";
import { listNotes } from "@/lib/notes";
import { localSrcSet } from "@/lib/productPhotos";
import { addressSchema, customerSchema, fieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";
import ChooseStep from "./ChooseStep";
import PayStep from "./PayStep";
import WhereStep from "./WhereStep";

const TITLES = ["Seu café", "Para onde vai?", "Como quer pagar?"] as const;
const [CHOOSE, WHERE, PAY] = [0, 1, 2] as const;
const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors";

interface QuickBuySheetProps {
  request: { slug: string; grind: Grind | null; packs: number };
  open: boolean;
  quickBuy: ReturnType<typeof useQuickBuy>;
}

const firstForm = (): CheckoutForm => ({ ...EMPTY_FORM, cep: maskCep(recallCep()), ...recallCustomer() });

/** The purchase in three touches, over any page: the coffee, the address, the payment. */
const QuickBuySheet = ({ request, open, quickBuy }: QuickBuySheetProps) => {
  const { user } = useAuth();
  const { data: product, isLoading } = useProdutoBySlug(request.slug);
  const [form, setForm] = useState(firstForm);

  // What the customer typed before the account answered wins over what is saved there.
  useEffect(() => {
    if (!user) return;
    let active = true;
    loadSavedCustomer(user)
      .then((saved) => { if (active) setForm((current) => ({ ...current, ...saved, ...Object.fromEntries(Object.entries(current).filter(([key, value]) => value !== EMPTY_FORM[key as keyof CheckoutForm])) })); })
      .catch((error: unknown) => console.error("[compra rápida] dados salvos", error));
    return () => { active = false; };
  }, [user]);

  const photo = product?.imagens?.[1] ?? product?.imagens?.[0];
  const step = product ? quickBuy.step : CHOOSE;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) quickBuy.close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col overflow-hidden rounded-t-[1.75rem] bg-background shadow-2xl outline-none duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom motion-reduce:animate-none lg:inset-0 lg:m-auto lg:grid lg:h-[min(46rem,92dvh)] lg:w-[62rem] lg:max-w-[94vw] lg:grid-cols-[24rem_1fr] lg:rounded-[1.75rem] lg:data-[state=closed]:slide-out-to-bottom-8 lg:data-[state=open]:slide-in-from-bottom-8 lg:data-[state=closed]:fade-out-0 lg:data-[state=open]:fade-in-0"
        >
          <div className={cn("relative isolate h-[clamp(9.5rem,34dvh,19rem)] shrink-0 overflow-hidden bg-brown-deep lg:block lg:h-full", step !== CHOOSE && "hidden")}>
            {photo && <img src={photo.url} srcSet={localSrcSet(photo.url)} sizes="(min-width: 1024px) 24rem, 100vw" alt={photo.alt_text ?? ""} className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_66%] lg:object-center" />}
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,hsl(var(--scrim)/0.96),hsl(var(--scrim)/0.7)_26%,transparent_58%)]" />
            {product && (
              <div className="absolute inset-x-0 bottom-0 p-5 text-white lg:p-8">
                <p className="font-display text-[2.25rem] leading-[0.95] lg:text-5xl">{coffeeName(product.nome)}</p>
                <p className="mt-1.5 font-body text-base leading-snug text-cream-200">{product.nome.slice(coffeeName(product.nome).length).trim()}{product.notas_sensoriais?.length ? `, notas de ${listNotes(product.notas_sensoriais)}` : ""}</p>
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col lg:h-full">
            <div className={cn("z-10 flex items-center gap-2 px-3 pt-2 lg:static lg:px-8 lg:pt-6", step === CHOOSE && "absolute inset-x-0 top-0 lg:relative")}>
              {step !== CHOOSE && <button type="button" onClick={quickBuy.back} aria-label="Voltar um passo" className={cn(round, "text-brown-dark hover:bg-cream-300")}><ChevronLeft className="h-6 w-6" /></button>}
              <Dialog.Title className={cn("min-w-0 flex-1 font-display text-[1.45rem] leading-none min-[360px]:text-[1.75rem] text-brown-dark lg:pl-2 lg:text-4xl", step === CHOOSE && "opacity-0 lg:opacity-100")}>{TITLES[step]}</Dialog.Title>
              <button type="button" onClick={quickBuy.close} aria-label="Fechar a compra" className={cn(round, "text-brown-dark hover:bg-cream-300", step === CHOOSE && "bg-background/90 lg:bg-transparent")}><X className="h-5 w-5" /></button>
            </div>
            <ol aria-label="Passos da compra" className="grid shrink-0 grid-cols-3 gap-1.5 px-5 pb-3 pt-3 lg:px-10 lg:pb-5">
              {TITLES.map((title, index) => <li key={title} aria-current={index === step ? "step" : undefined} className={cn("h-1 rounded-full transition-colors duration-300", index <= step ? "bg-gold" : "bg-cream-500")}><span className="sr-only">{title}</span></li>)}
            </ol>
            {product
              ? <Purchase key={`${request.slug}-${request.grind}-${request.packs}`} product={product} request={request} open={open} quickBuy={quickBuy} form={form} setForm={setForm} signedIn={Boolean(user)} />
              : isLoading ? <Waiting /> : <Missing onClose={quickBuy.close} />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

interface PurchaseProps extends QuickBuySheetProps {
  product: ProductWithVariants;
  form: CheckoutForm;
  setForm: React.Dispatch<React.SetStateAction<CheckoutForm>>;
  signedIn: boolean;
}

const Purchase = ({ product, request, open, quickBuy, form, setForm, signedIn }: PurchaseProps) => {
  const navigate = useNavigate();
  const { addItem, closeCart } = useCart();
  const choice = useProductChoice(product, { grind: request.grind, packs: request.packs });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [remember, setRemember] = useState(isRememberedHere);
  /** "Mudar", in the payment, opens the fields; the back button only shows what was filled. */
  const [editing, setEditing] = useState(false);
  const body = useRef<HTMLDivElement>(null);

  const update: UpdateForm = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))));
  };

  const missing = missingFields(form);
  const complete = Object.keys(missing).length === 0;
  // A step kept in the history of a page that was reloaded without the data goes back to where the data is asked.
  const step: QuickBuyStep = quickBuy.step === PAY && !complete ? WHERE : quickBuy.step;
  const purchase = useQuickPurchase({ item: choice.item, form, update, quoting: open && step !== CHOOSE, remember });

  useEffect(() => { body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [errors]);

  if (!choice.available) return <Missing soldOut onClose={quickBuy.close} />;

  const confirmAddress = () => {
    if (complete) { setErrors({}); setEditing(false); quickBuy.goTo(PAY); } else setErrors(missing);
  };
  const addToCart = () => { addItem(choice.item); quickBuy.close(); };
  const finishInCheckout = () => { addItem(choice.item); closeCart(); navigate("/checkout"); };

  return (
    <div ref={body} key={step} className="flex min-h-0 flex-1 flex-col motion-safe:animate-fade-in">
      {step === CHOOSE && <ChooseStep choice={choice} slug={product.slug} onNext={() => quickBuy.goTo(complete ? PAY : WHERE)} onAddToCart={addToCart} />}
      {step === WHERE && (
        <WhereStep editing={editing} form={form} errors={errors} update={update} signedIn={signedIn} remember={remember} onRemember={setRemember} onNext={confirmAddress}
          onForget={() => { forgetCustomer(); setRemember(false); setForm(EMPTY_FORM); }} />
      )}
      {step === PAY && <PayStep item={choice.item} form={form} offers={purchase.offers} paying={purchase.paying} onShipping={purchase.chooseShipping} onEdit={() => { setEditing(true); quickBuy.goTo(WHERE); }} onPay={(method) => void purchase.pay(method)} onCheckout={finishInCheckout} />}
    </div>
  );
};

/** Everything still missing to deliver, with the reason under each field. */
function missingFields(form: CheckoutForm): Record<string, string> {
  const customer = customerSchema.safeParse(form);
  const address = addressSchema.safeParse(form);
  return { ...(address.success === false ? fieldErrors(address.error) : {}), ...(customer.success === false ? fieldErrors(customer.error) : {}) };
}

const Waiting = () => (
  <div className="space-y-3 px-5 pb-8 lg:px-10" role="status" aria-label="Carregando o café">
    {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-cream-300" />)}
  </div>
);

const Missing = ({ soldOut = false, onClose }: { soldOut?: boolean; onClose: () => void }) => (
  <div className="px-5 pb-10 font-body lg:px-10">
    <p className="text-lg leading-snug text-brown">{soldOut ? "Este café acabou agora. Os outros estão na loja." : "Este café saiu da loja. Os que temos hoje estão na página de cafés."}</p>
    <Button type="button" className="mt-5 w-full" onClick={onClose}>Voltar para a loja</Button>
  </div>
);

export default QuickBuySheet;
