import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import Header from "./Header";
import Footer from "./Footer";
import BottomNav from "./BottomNav";
import CartDrawer from "@/components/cart/CartDrawer";
import PWAInstallPrompt from "./PWAInstallPrompt";
import TiaoGuide from "@/components/tiao/TiaoGuide";
import CookieBanner from "./CookieBanner";
import { usePrefetchRoutes } from "@/hooks/usePrefetchRoutes";
import { trackPageView } from "@/lib/analytics";

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  usePrefetchRoutes();
  const location = useLocation();

  useEffect(() => {
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    trackPageView(location.pathname, document.title);
  }, [location.pathname]);
  
  return (
    <div className="min-h-screen flex flex-col">
      {/* Skip to content (accessibility) */}
      <a href="#main-content" className="skip-to-content">Ir para o conteúdo</a>
      <Header />
      <main id="main-content" className="flex-1 mb-bottom-nav">
        {children}
      </main>
      <Footer />
      <TiaoGuide />
      <CartDrawer />
      <BottomNav />
      <PWAInstallPrompt />
      <CookieBanner />
    </div>
  );
};

export default Layout;
