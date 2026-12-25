import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { enableAnalyticsAfterConsent } from "@/lib/analytics";

const COOKIE_KEY = "laregence_cookie_consent";

const CookieBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem(COOKIE_KEY);
      if (!consent) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    // LGPD: ativa GA4/Pixel só depois do opt-in explícito
    enableAnalyticsAfterConsent();
    setVisible(false);
  };

  const reject = () => {
    try { localStorage.setItem(COOKIE_KEY, "rejected"); } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 fixed inset-x-3 bottom-[calc(var(--bottom-nav)+0.75rem)] z-[45] lg:inset-x-auto lg:bottom-6 lg:left-6 lg:max-w-md"
    >
      <div className="rounded-2xl border border-cream-400 bg-card p-4 shadow-xl">
        <p className="font-body text-sm leading-snug text-brown">
          Usamos cookies para medir visitas e melhorar a loja.{" "}
          <Link to="/politica-privacidade" className="text-gold-ink underline underline-offset-2">Saiba mais</Link>
        </p>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1 font-body" onClick={reject}>Recusar</Button>
          <Button size="sm" className="flex-1 bg-brown-dark font-body text-cream-100 hover:bg-brown-deep" onClick={accept}>Aceitar</Button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
