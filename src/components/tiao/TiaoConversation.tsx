import { useEffect, useRef } from "react";
import type { TiaoMessage } from "@/hooks/useTiaoChat";
import { cn } from "@/lib/utils";
import TiaoCards from "./TiaoCards";
import TiaoPose from "./TiaoPose";

interface TiaoConversationProps { messages: TiaoMessage[]; thinking: boolean; onDone: () => void }

/** The balloons, always at the last one. Screen readers hear each answer when it arrives. */
const TiaoConversation = ({ messages, thinking, onDone }: TiaoConversationProps) => {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" }); }, [messages.length, thinking]);

  return (
    <div role="log" aria-live="polite" aria-label="Conversa com o Tião" className="space-y-3">
      {messages.map((message) => (
        <div key={message.id} className={cn("flex", message.from === "customer" ? "justify-end" : "justify-start")}>
          <div className={cn("max-w-[88%]", message.cards.length > 0 && "w-[88%]")}>
            <p className={cn("w-fit whitespace-pre-line rounded-2xl px-4 py-2.5 font-body text-[15px] leading-relaxed",
              message.from === "customer" ? "ml-auto rounded-br-sm bg-brown-dark text-cream-100" : "rounded-bl-sm border border-cream-400 bg-card text-brown-dark")}>
              {message.text}
            </p>
            {message.cards.length > 0 && <TiaoCards cards={message.cards} onDone={onDone} />}
          </div>
        </div>
      ))}
      {thinking && (
        <div className="flex items-center gap-2" role="status">
          <TiaoPose pose="ouvir" size={40} />
          <span className="font-body text-sm text-muted-foreground motion-safe:animate-pulse">O Tião está pensando…</span>
        </div>
      )}
      <div ref={end} />
    </div>
  );
};

export default TiaoConversation;
