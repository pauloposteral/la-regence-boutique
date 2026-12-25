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
  /** The page opens with a photo up to the top edge (see AlbumFrame). */
  overPhoto?: boolean;
  /** The page brings its own bar for the phone (see ActionBar), in place of the store menu. */
  actionBar?: boolean;
}

const Layout = ({ children, overPhoto = false, actionBar = false }: LayoutProps) => {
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
    <div className={cn("flex min-h-screen flex-col pb-[var(--bottom-nav)] lg:pb-0", actionBar && "with-action-bar")}>
      {/* Skip to content (accessibility) */}
      <a href="#main-content" className="skip-to-content">Ir para o conteúdo</a>
      <Header overPhoto={overPhoto} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
      <TiaoGuide />
      <CartDrawer />
      {!actionBar && <BottomNav />}
      <PWAInstallPrompt />
      <CookieBanner />
    </div>
  );
};

export default Layout;
