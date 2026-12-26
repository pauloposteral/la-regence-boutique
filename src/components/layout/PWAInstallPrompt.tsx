import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Event of Chrome and Edge that is not in the TypeScript DOM library. */
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "lr_pwa_dismissed";
const QUIET_MS = 30 * 86_400_000;
const DELAY_MS = 30_000;

/** `buying`: the page has its own bar and the choices right above it, where this invitation would cover them. */
const PWAInstallPrompt = ({ buying = false }: { buying?: boolean }) => {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = Number(localStorage.getItem(DISMISSED_KEY));
    if (dismissed && Date.now() - dismissed < QUIET_MS) return;
    let timer: number | undefined;
    const keep = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
      timer = window.setTimeout(() => setVisible(true), DELAY_MS);
    };
    window.addEventListener("beforeinstallprompt", keep);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.clearTimeout(timer);
    };
  }, []);

  if (!visible || !install || buying) return null;

  const close = () => {
    setVisible(false);
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  };

  return (
    <div role="region" aria-label="Instalar a loja" className="fixed inset-x-3 bottom-[calc(var(--bottom-nav)+0.75rem)] z-[44] flex items-center gap-2 rounded-2xl border border-cream-600 bg-background py-2 pl-4 pr-1 lg:inset-x-auto lg:bottom-6 lg:left-6">
      <p className="flex-1 font-body text-[15px] leading-snug text-brown-dark">Deixe a loja na tela inicial.</p>
      <Button size="sm" onClick={() => { void install.prompt(); setVisible(false); }}>Instalar</Button>
      <Button variant="ghost" size="icon" aria-label="Agora não" onClick={close}><X /></Button>
    </div>
  );
};

export default PWAInstallPrompt;
