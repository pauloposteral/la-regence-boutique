import { useState, useEffect, forwardRef } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const PWAInstallPrompt = forwardRef<HTMLDivElement>((_, ref) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("lr_pwa_dismissed");
    if (dismissed && Date.now() - parseInt(dismissed) < 30 * 86400000) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setTimeout(() => setVisible(true), 30000);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setVisible(false);
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem("lr_pwa_dismissed", Date.now().toString());
  };

  if (!visible) return null;

  return (
    <div
      className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 fixed bottom-[calc(var(--bottom-nav)+0.75rem)] lg:bottom-4 left-4 right-4 lg:left-auto lg:right-4 lg:max-w-sm z-50 bg-card border border-cream-400 rounded-2xl shadow-xl p-4"
    >
      <button type="button" onClick={dismiss} aria-label="Agora não" className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-cream-200">
        <X className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gold/10 rounded-xl flex items-center justify-center shrink-0 border border-gold/15">
          <Download className="w-5 h-5 text-gold-ink" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display text-sm font-semibold text-brown-dark">Instalar La Regence</p>
          <p className="text-xs font-body text-muted-foreground">Acesse mais rápido pela tela inicial</p>
        </div>
        <Button size="sm" className="font-body text-xs shrink-0" onClick={install}>
          Instalar
        </Button>
      </div>
    </div>
  );
});

PWAInstallPrompt.displayName = "PWAInstallPrompt";

export default PWAInstallPrompt;
