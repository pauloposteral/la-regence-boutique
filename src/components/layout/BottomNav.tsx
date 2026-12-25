import { Link, useLocation } from "react-router-dom";
import { Coffee, Home, PackageOpen, ShoppingBag, User, type LucideIcon } from "lucide-react";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";
import { useCart } from "@/contexts/CartContext";
import { formatItemCount } from "@/lib/cartSanitize";
import { hidesTiao } from "@/lib/tiaoGuide";
import { cn } from "@/lib/utils";

const itemClass = "relative flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-1 font-body text-xs transition-colors";

const PlaceLink = ({ icon: Icon, label, to, active }: { icon: LucideIcon; label: string; to: string; active: boolean }) => (
  <Link to={to} aria-current={active ? "page" : undefined} className={cn(itemClass, active ? "font-semibold text-brown-dark before:absolute before:inset-x-4 before:top-0 before:h-0.5 before:bg-gold" : "text-brown")}>
    <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" /> {label}
  </Link>
);

/** The store at the thumb. The Tião has the middle: he helps from any page without covering it. */
const BottomNav = () => {
  const { pathname } = useLocation();
  const { totalItems, openCart, isOpen: cartOpen } = useCart();

  if (/^\/(admin|checkout)(\/|$)/.test(pathname) || cartOpen) return null;

  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-40 border-t border-cream-500 bg-background pb-safe lg:hidden">
      <ul className="grid grid-cols-5">
        <li><PlaceLink icon={Home} label="Início" to="/" active={pathname === "/"} /></li>
        <li><PlaceLink icon={PackageOpen} label="Clube" to="/assinatura" active={pathname.startsWith("/assinatura")} /></li>
        <li>
          {hidesTiao(pathname) ? <PlaceLink icon={Coffee} label="Cafés" to="/cafes" active={false} /> : (
            <button type="button" onClick={openTiao} aria-label="Perguntar ao Tião" className={cn(itemClass, "text-brown")}>
              <span className="-mt-5 block h-12 w-12 overflow-hidden rounded-full border-2 border-gold bg-brown-deep"><TiaoPose pose="rosto" size={48} className="h-full w-full object-cover" /></span>
              Tião
            </button>
          )}
        </li>
        <li>
          <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={cn(itemClass, "text-brown")}>
            <span className="relative">
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden="true" />
              {totalItems > 0 && <span key={totalItems} className="badge-bounce absolute -right-2.5 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-brown-deep">{formatItemCount(totalItems)}</span>}
            </span>
            Carrinho
          </button>
        </li>
        <li><PlaceLink icon={User} label="Conta" to="/conta" active={/^\/(conta|auth)(\/|$)/.test(pathname)} /></li>
      </ul>
    </nav>
  );
};

export default BottomNav;
