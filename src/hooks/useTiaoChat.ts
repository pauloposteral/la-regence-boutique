import { useCallback, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { TiaoCard } from "../../supabase/functions/_shared/tiaoChat";

export type { TiaoCard };
export interface TiaoMessage { id: number; from: "customer" | "tiao"; text: string; cards: TiaoCard[] }

const HISTORY = 12;
const FAILURES: Record<number, string> = {
  429: "Calma que eu me perdi, foram muitas mensagens. Espera uns minutinhos ou chama a equipe no WhatsApp.",
};
const OFFLINE = "Estou sem sinal agora. Use as opções do começo ou fale com a equipe no WhatsApp.";

function isCard(value: unknown): value is TiaoCard {
  return value !== null && typeof value === "object" && typeof (value as { tipo?: unknown }).tipo === "string";
}

/** The conversation lives only in this page: closing the store forgets it. */
export function useTiaoChat() {
  const [messages, setMessages] = useState<TiaoMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(1);
  const busy = useRef(false);

  const send = useCallback(async (raw: string) => {
    const text = raw.trim();
    if (!text || busy.current) return;
    busy.current = true;
    const question: TiaoMessage = { id: nextId.current++, from: "customer", text, cards: [] };
    const history = [...messages, question];
    setMessages(history);
    setThinking(true);
    const reply = (answer: string, cards: TiaoCard[]) => setMessages((current) => [...current, { id: nextId.current++, from: "tiao", text: answer, cards }]);
    try {
      const { data, error } = await supabase.functions.invoke("tiao-chat", {
        body: { messages: history.slice(-HISTORY).map((message) => ({ role: message.from === "customer" ? "user" : "assistant", content: message.text })) },
      });
      if (error) throw error;
      if (typeof data?.texto !== "string" || !data.texto) throw new Error("Resposta vazia");
      reply(data.texto, Array.isArray(data.cartoes) ? data.cartoes.filter(isCard) : []);
    } catch (cause: unknown) {
      console.error("[tiao] conversa", cause);
      const status = (cause as { context?: { status?: number } })?.context?.status ?? 0;
      reply(FAILURES[status] ?? OFFLINE, [{ tipo: "equipe" }]);
    } finally {
      busy.current = false;
      setThinking(false);
    }
  }, [messages]);

  return { messages, thinking, send };
}
