import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { parcelUrl } from "@/lib/trackingUrl";

const TrackingCode = ({ code, url }: { code: string; url?: string | null }) => {
  const href = parcelUrl(code, url);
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
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 max-w-full items-center break-all font-semibold tabular-nums text-gold-ink underline underline-offset-4">Rastrear {code}</a>
        : <span className="min-w-0 select-all break-all font-semibold tabular-nums">{code}</span>}
      <Button variant="ghost" size="icon" onClick={() => void copy()} aria-label={copied ? "Código copiado" : "Copiar o código"}>{copied ? <Check /> : <Copy />}</Button>
      {!href && <span className="basis-full text-sm">Use este código no site da transportadora indicada no e-mail de envio.</span>}
    </p>
  );
};

export default TrackingCode;
