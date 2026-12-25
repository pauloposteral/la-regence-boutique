import { useState } from "react";
import { Mic, SendHorizontal } from "lucide-react";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { cn } from "@/lib/utils";

const MAX_CHARS = 600;

/** The line where the customer writes, or speaks, to the Tião. */
const TiaoAsk = ({ onAsk, disabled = false, autoFocus = false }: { onAsk: (text: string) => void; disabled?: boolean; autoFocus?: boolean }) => {
  const [text, setText] = useState("");
  const ask = (value: string) => { if (value.trim() && !disabled) { onAsk(value); setText(""); } };
  const speech = useSpeechInput(ask);

  return (
    <form onSubmit={(event) => { event.preventDefault(); ask(text); }} className="flex items-center gap-1 rounded-full border-2 border-cream-500 bg-card pl-4 pr-1 focus-within:border-gold">
      <input
        aria-label="Mensagem para o Tião" value={text} onChange={(event) => setText(event.target.value)} maxLength={MAX_CHARS} autoComplete="off" enterKeyHint="send" autoFocus={autoFocus}
        placeholder={speech.listening ? "Pode falar…" : "Pergunte do seu jeito"} className="h-12 min-w-0 flex-1 bg-transparent font-body text-base text-brown-dark outline-none placeholder:text-muted-foreground"
      />
      {speech.supported && !text && (
        <button type="button" onClick={speech.toggle} aria-label={speech.listening ? "Parar de ouvir" : "Falar com o Tião"} aria-pressed={speech.listening}
          className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", speech.listening ? "bg-destructive text-white motion-safe:animate-pulse" : "text-gold-ink")}>
          <Mic className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      <button type="submit" aria-label="Enviar" disabled={disabled || !text.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40">
        <SendHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
};

export default TiaoAsk;
