import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const carrierUrl = (code: string) => `https://www.linkcorreios.com.br/?id=${encodeURIComponent(code)}`;

const TrackingCode = ({ code, url }: { code: string; url?: string | null }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (cause: unknown) {
      console.warn("[rastreio] copiar", cause);
      toast.error("Não deu para copiar. Segure o código para selecionar.");
    }
  };
  return (
    <p className="flex flex-wrap items-center gap-x-1 font-body text-base text-brown">
      <a href={url || carrierUrl(code)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold tabular-nums text-gold-ink underline underline-offset-4">Rastrear {code}</a>
      <Button variant="ghost" size="icon" onClick={() => void copy()} aria-label={copied ? "Código copiado" : "Copiar o código"}>{copied ? <Check /> : <Copy />}</Button>
    </p>
  );
};

export default TrackingCode;
