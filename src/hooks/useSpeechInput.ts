import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechResult { results: ArrayLike<ArrayLike<{ transcript: string }>> }
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: SpeechResult) => void) | null; onend: (() => void) | null; onerror: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
type RecognitionClass = new () => Recognition;

// WHY the cast: the speech API is in Chrome and Safari, but not in the DOM types of TypeScript.
const speechClass = (): RecognitionClass | undefined => {
  if (typeof window === "undefined") return undefined;
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

/** Speaks instead of typing, where the browser can. `onText` gets the sentence when the person stops. */
export function useSpeechInput(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const handler = useRef(onText);
  handler.current = onText;

  useEffect(() => () => recognition.current?.abort(), []);

  const toggle = useCallback(() => {
    if (recognition.current) { recognition.current.stop(); return; }
    const Speech = speechClass();
    if (!Speech) return;
    const session = new Speech();
    session.lang = "pt-BR";
    session.interimResults = false;
    session.continuous = false;
    session.onresult = (event) => { const text = event.results[0]?.[0]?.transcript; if (text) handler.current(text); };
    session.onend = () => { recognition.current = null; setListening(false); };
    session.onerror = () => { recognition.current = null; setListening(false); };
    recognition.current = session;
    setListening(true);
    try { session.start(); } catch { recognition.current = null; setListening(false); }
  }, []);

  return { supported: speechClass() !== undefined, listening, toggle };
}
