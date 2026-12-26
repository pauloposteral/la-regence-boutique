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
    try { localStorage.setItem(COOKIE_KEY, "rejected"); } catch (error: unknown) { console.warn("[cookies] escolha não guardada", error); }
    setVisible(false);
  };

  if (!visible) return null;

  // One line, right above the menu: on a phone it may cover the thumbnails, never the main button of the page.
  // On a low screen (iPhone SE) the prices sit there, so it goes under the tabs, over the picture.
  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed inset-x-2 bottom-[calc(var(--bottom-nav)+0.375rem)] low:bottom-auto low:top-[calc(var(--header)+3.125rem)] z-[45] flex items-center gap-1.5 rounded-2xl border border-cream-600 bg-background py-1.5 pl-3.5 pr-1.5 motion-safe:animate-in motion-safe:fade-in lg:inset-x-auto lg:bottom-6 lg:left-6 lg:gap-3 lg:pl-5"
    >
      <p className="flex-1 font-body text-sm leading-tight text-brown">
        Cookies para medir visitas. <Link to="/politica-privacidade" className="whitespace-nowrap text-gold-ink underline underline-offset-2">Saiba mais</Link>
      </p>
      <Button variant="ghost" size="sm" className="px-3" onClick={reject}>Recusar</Button>
      <Button size="sm" className="px-4" onClick={accept}>Aceitar</Button>
    </div>
  );
};

export default CookieBanner;
