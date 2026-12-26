import { useEffect, useRef, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CardInside } from "@/lib/checkoutPayment";
import { formatBRL } from "@/lib/money";
import { mountCardFields, type CardFields } from "@/lib/stripeFields";
import { cn } from "@/lib/utils";

interface CardPaymentProps {
  card: CardInside;
  total: number;
  onPaid: () => void;
  /** The fields did not open here: the page of Stripe takes over. */
  onOutside: () => void;
}

/** The card, Apple Pay and Google Pay without leaving the store. */
const CardPayment = ({ card, total, onPaid, onOutside }: CardPaymentProps) => {
  const wallets = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const fields = useRef<CardFields | null>(null);
  const paid = useRef(onPaid);
  paid.current = onPaid;
  const [state, setState] = useState<"opening" | "ready" | "paying" | "failed">("opening");
  const [hasWallet, setHasWallet] = useState(false);
  const [problem, setProblem] = useState("");

  const finish = (reason: string | null) => {
    if (reason === null) { paid.current(); return; }
    setProblem(reason);
    setState("ready");
  };

  useEffect(() => {
    let gone = false;
    if (!wallets.current || !holder.current) return;
    mountCardFields({
      publishableKey: card.publishableKey, clientSecret: card.clientSecret, wallets: wallets.current, card: holder.current,
      onReady: () => { if (!gone) setState("ready"); }, onWallets: (available) => { if (!gone) setHasWallet(available); }, onWalletPaid: (reason) => { if (!gone) finish(reason); },
    })
      .then((mounted) => { if (gone) mounted.destroy(); else fields.current = mounted; })
      .catch((cause: unknown) => { console.error("[cartão] campos", cause); if (!gone) setState("failed"); });
    return () => { gone = true; fields.current?.destroy(); fields.current = null; };
  }, [card.clientSecret, card.publishableKey]);

  const pay = async () => {
    if (!fields.current || state !== "ready") return;
    setProblem("");
    setState("paying");
    try { finish(await fields.current.pay()); }
    catch (cause: unknown) { console.error("[cartão] pagamento", cause); finish("O pagamento não terminou. Confira os dados e tente de novo."); }
  };

  if (state === "failed") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center font-body">
        <p className="type-sub text-plum">O cartão não abriu aqui</p>
        <p className="mt-1 text-base text-brown">Nada foi cobrado. Você pode pagar na página segura do Stripe.</p>
        <Button size="lg" className="mt-5 w-full max-w-sm" onClick={onOutside}>Pagar no Stripe</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col font-body">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 lg:px-10">
        <div ref={wallets} className={cn(!hasWallet && "h-0 overflow-hidden")} />
        {hasWallet && <p className="my-3 flex items-center gap-4 text-[15px] text-muted-foreground before:h-px before:flex-1 before:bg-cream-500 after:h-px after:flex-1 after:bg-cream-500">ou com cartão</p>}
        {state === "opening" && <div role="status" aria-label="Abrindo os campos do cartão" className="space-y-3">{[0, 1, 2].map((row) => <div key={row} className="h-12 animate-pulse rounded-xl bg-cream-300 motion-reduce:animate-none" />)}</div>}
        <div ref={holder} />
        {problem && <p role="alert" className="mt-3 text-base text-destructive">{problem}</p>}
      </div>
      <div className="border-t border-cream-500 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:px-10 lg:pb-6">
        <Button size="lg" className="w-full" disabled={state !== "ready"} aria-busy={state === "paying"} onClick={() => void pay()}>
          {state === "paying" ? <><Loader2 className="animate-spin" /> Pagando…</> : <><Lock /> Pagar {formatBRL(total)}</>}
        </Button>
      </div>
    </div>
  );
};

export default CardPayment;
