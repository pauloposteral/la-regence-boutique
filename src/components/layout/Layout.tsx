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
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
  /** The page brings its own bar for the phone (see ActionBar), in place of the store menu. */
  actionBar?: boolean;
  /** On the phone the page is one screen: nothing scrolls down (see `Deck` and `Pages`). */
  oneScreen?: boolean;
}

const Layout = ({ children, actionBar = false, oneScreen = false }: LayoutProps) => {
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
    <div className={cn("flex min-h-screen flex-col", oneScreen && "one-screen", actionBar && "with-action-bar")}>
      {/* Skip to content (accessibility) */}
      <a href="#main-content" className="skip-to-content">Ir para o conteúdo</a>
      <Header />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
      {/* The ground of the foot goes on under the bar of the phone. */}
      <div aria-hidden="true" className="foot-ground h-[var(--bottom-nav)] bg-plum lg:hidden" />
      <TiaoGuide />
      <CartDrawer />
      {!actionBar && <BottomNav />}
      <PWAInstallPrompt />
      <CookieBanner />
    </div>
  );
};

export default Layout;
