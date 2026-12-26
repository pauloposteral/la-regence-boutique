/** The fields of the card, drawn by Stripe inside the page of the store. The number of the card never touches this code. */

interface StripeElement { mount: (node: HTMLElement) => void; destroy: () => void; on: (event: string, listener: (payload: never) => void) => void }
interface ConfirmResult { type: "success" | "error"; error?: { message?: string } }
interface StripeCheckout {
  createPaymentElement: (options?: Record<string, unknown>) => StripeElement;
  createExpressCheckoutElement: (options?: Record<string, unknown>) => StripeElement;
  confirm: (options?: Record<string, unknown>) => Promise<ConfirmResult>;
}
type StripeFactory = (key: string, options?: Record<string, unknown>) => { initCheckout: (options: Record<string, unknown>) => Promise<StripeCheckout> };

/** WHY this version: it is the pair of the version of the API used by `create-checkout-payment`. The two change together. */
const SCRIPT = "https://js.stripe.com/basil/stripe.js";
let loading: Promise<StripeFactory> | null = null;

/** Comes only when someone is going to pay by card. */
export function loadStripe(): Promise<StripeFactory> {
  loading ??= new Promise<StripeFactory>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const factory = (window as Window & { Stripe?: StripeFactory }).Stripe;
      if (factory) resolve(factory);
      else reject(new Error("Stripe não carregou"));
    };
    script.onerror = () => { script.remove(); reject(new Error("Stripe não carregou")); };
    document.head.appendChild(script);
  }).catch((error: unknown) => { loading = null; throw error; });
  return loading;
}

export interface CardFields { pay: () => Promise<string | null>; destroy: () => void }

interface MountOptions {
  publishableKey: string;
  clientSecret: string;
  wallets: HTMLElement;
  card: HTMLElement;
  onReady: () => void;
  onWallets: (available: boolean) => void;
  /** A wallet finished: null when it was paid, or what went wrong. */
  onWalletPaid: (problem: string | null) => void;
}

/** Draws the wallets of this phone and the fields of the card. `pay` answers null when it was paid, or the reason to show. */
export async function mountCardFields({ publishableKey, clientSecret, wallets, card, onReady, onWallets, onWalletPaid }: MountOptions): Promise<CardFields> {
  const stripe = (await loadStripe())(publishableKey, { locale: "pt-BR" });
  const checkout = await stripe.initCheckout({
    fetchClientSecret: async () => clientSecret,
    elementsOptions: { appearance: { theme: "stripe", variables: { colorPrimary: "#8a5206", colorText: "#301c38", colorDanger: "#b3261e", borderRadius: "12px", fontSizeBase: "16px" } } },
  });
  const confirm = async (options: Record<string, unknown> = {}): Promise<string | null> => {
    const result = await checkout.confirm({ redirect: "if_required", ...options });
    return result.type === "success" ? null : result.error?.message ?? "O cartão não passou. Confira os dados.";
  };
  const express = checkout.createExpressCheckoutElement({ buttonHeight: 48 });
  express.on("ready", (event: never) => onWallets(Boolean((event as { availablePaymentMethods?: unknown }).availablePaymentMethods)));
  express.on("confirm", (event: never) => { void confirm({ expressCheckoutConfirmEvent: event }).then(onWalletPaid); });
  const payment = checkout.createPaymentElement({ layout: "tabs" });
  payment.on("ready", () => onReady());
  express.mount(wallets);
  payment.mount(card);
  return { pay: () => confirm(), destroy: () => { express.destroy(); payment.destroy(); } };
}
