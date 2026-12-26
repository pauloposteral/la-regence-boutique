import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Price from "@/components/Price";
import { Button } from "@/components/ui/button";
import { paymentState, type PixInside } from "@/lib/checkoutPayment";

interface PixPaymentProps {
  pix: PixInside;
  orderId: string;
  total: number;
  onPaid: () => void;
  /** The code expired: back to the ways of paying, where a new one is made. */
  onOver: () => void;
}

const ASK_EVERY_MS = 4000;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** The Pix paid without leaving the store: copy, pay in the bank, come back. The page finds out by itself. */
const PixPayment = ({ pix, orderId, total, onPaid, onOver }: PixPaymentProps) => {
  const [copied, setCopied] = useState(false);
  const [left, setLeft] = useState(() => Math.max(0, pix.expiresAt - Math.floor(Date.now() / 1000)));
  const done = useRef({ onPaid, onOver });
  done.current = { onPaid, onOver };

  useEffect(() => {
    const timer = setInterval(() => setLeft(Math.max(0, pix.expiresAt - Math.floor(Date.now() / 1000))), 1000);
    return () => clearInterval(timer);
  }, [pix.expiresAt]);

  // Asks while the page is in view, and at once when the customer comes back from the app of the bank.
  useEffect(() => {
    let stopped = false;
    let asking = false;
    const ask = async () => {
      if (stopped || asking || document.hidden) return;
      asking = true;
      const state = await paymentState(orderId);
      asking = false;
      if (stopped || state === "waiting") return;
      stopped = true;
      if (state === "paid") done.current.onPaid();
      else done.current.onOver();
    };
    const timer = setInterval(() => void ask(), ASK_EVERY_MS);
    const back = () => void ask();
    document.addEventListener("visibilitychange", back);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [orderId]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pix.code);
      setCopied(true);
    } catch (cause: unknown) {
      console.warn("[pix] copiar", cause);
      toast.error("Não deu para copiar sozinho. Toque no código e copie.");
    }
  };

  if (left === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center font-body">
        <p className="type-sub text-plum">Este código venceu</p>
        <p className="mt-1 text-base text-brown">Nada foi cobrado. Faça outro e pague em até uma hora.</p>
        <Button size="lg" className="mt-5 w-full max-w-sm" onClick={onOver}>Fazer outro código</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] font-body lg:px-10 lg:pb-8">
      <div className="rounded-3xl bg-leaf-soft p-4 text-center">
        <Price value={total} className="text-[2.6rem] leading-none text-plum" />
        <img src={pix.image} alt="QR code do Pix" width={240} height={240} className="mx-auto mt-3 h-[min(12rem,24svh)] w-[min(12rem,24svh)] rounded-2xl bg-white p-2 lg:h-60 lg:w-60" />
        <p className="mt-2 text-[15px] tabular-nums text-brown">Vale por {clock(left)}</p>
      </div>
      <input readOnly aria-label="Código do Pix, copia e cola" value={pix.code} onFocus={(event) => event.currentTarget.select()} className="mt-3 h-12 w-full truncate rounded-xl border border-cream-600 bg-card px-4 text-[15px] text-brown" />
      <Button size="lg" onClick={() => void copy()} className="mt-2.5 w-full">{copied ? <><Check /> Copiado, cole no banco</> : <><Copy /> Copiar o código</>}</Button>
      <p role="status" className="mt-3 flex items-start gap-3 text-[15px] leading-snug text-brown">
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-gold-ink motion-reduce:animate-none" aria-hidden="true" />
        Pague no app do seu banco, em Pix copia e cola, e volte. Esta tela muda sozinha quando o pagamento cair.
      </p>
    </div>
  );
};

export default PixPayment;
