import { Link2, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface ShareButtonsProps {
  url: string;
  title: string;
  /** One line, for a small place. */
  compact?: boolean;
}

/** The phone's own share sheet when there is one; WhatsApp and the link otherwise. */
const ShareButtons = ({ url, title, compact = false }: ShareButtonsProps) => {
  const fullUrl = `${window.location.origin}${url}`;

  const share = async () => {
    try {
      await navigator.share({ title, url: fullUrl });
    } catch (cause: unknown) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      console.error("[produto] compartilhar", cause);
      toast.error("Não deu para compartilhar agora.");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Link copiado");
    } catch (cause: unknown) {
      console.error("[produto] copiar link", cause);
      toast.error("Não deu para copiar o link.");
    }
  };

  if (compact) {
    const native = typeof navigator.share === "function";
    return <Button variant="ghost" className="h-full w-full rounded-2xl text-base" onClick={() => void (native ? share() : copy())}>{native ? <Share2 /> : <Link2 />} {native ? "Compartilhar" : "Copiar link"}</Button>;
  }
  if (typeof navigator.share === "function") {
    return <Button variant="outline" onClick={() => void share()}><Share2 /> Compartilhar este café</Button>;
  }
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button asChild variant="outline"><a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${fullUrl}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> Enviar no WhatsApp</a></Button>
      <Button variant="outline" onClick={() => void copy()}><Link2 /> Copiar link</Button>
    </div>
  );
};

export default ShareButtons;
