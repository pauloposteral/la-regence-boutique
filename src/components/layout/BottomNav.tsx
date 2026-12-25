import { Link, useLocation } from "react-router-dom";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";
import { useCart } from "@/contexts/CartContext";
import { formatItemCount } from "@/lib/cartSanitize";
import { hidesTiao } from "@/lib/tiaoGuide";
import { cn } from "@/lib/utils";

const itemClass = "relative flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 font-body text-xs transition-colors";

const PlaceLink = ({ icon, label, to, active }: { icon: StoreIconName; label: string; to: string; active: boolean }) => (
  <Link to={to} aria-current={active ? "page" : undefined} className={cn(itemClass, active ? "font-semibold text-brown-dark" : "text-brown")}>
    <span className={cn("rounded-full px-3 transition-colors duration-300", active && "bg-gold/30")}><StoreIcon name={icon} className="h-8 w-8" /></span> {label}
  </Link>
);

/** The store at the thumb. The Tião has the middle: he helps from any page without covering it. */
const BottomNav = () => {
  const { pathname } = useLocation();
  const { totalItems, openCart, isOpen: cartOpen } = useCart();

  if (/^\/(admin|checkout)(\/|$)/.test(pathname) || cartOpen) return null;

  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl bg-background/[0.97] pb-safe shadow-[0_-10px_30px_-18px_hsl(var(--espresso)/0.5)] ring-1 ring-cream-500 backdrop-blur-md lg:hidden">
      <ul className="grid grid-cols-5">
        <li><PlaceLink icon="casa" label="Início" to="/" active={pathname === "/"} /></li>
        <li><PlaceLink icon="todo-mes" label="Clube" to="/assinatura" active={pathname.startsWith("/assinatura")} /></li>
        <li>
          {hidesTiao(pathname) ? <PlaceLink icon="xicara" label="Cafés" to="/cafes" active={false} /> : (
            <button type="button" onClick={openTiao} aria-label="Perguntar ao Tião" className={cn(itemClass, "text-brown")}>
              <span className="-mt-5 block h-12 w-12 overflow-hidden rounded-full border-2 border-gold bg-brown-deep"><TiaoPose pose="rosto" size={48} className="h-full w-full object-cover" /></span>
              Tião
            </button>
          )}
        </li>
        <li>
          <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={cn(itemClass, "text-brown")}>
            <span className="relative">
              <StoreIcon name="sacola" className="h-8 w-8" />
              {totalItems > 0 && <span key={totalItems} className="badge-bounce absolute -right-2 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-brown-deep">{formatItemCount(totalItems)}</span>}
            </span>
            Carrinho
          </button>
        </li>
        <li><PlaceLink icon="perfil" label="Conta" to="/conta" active={/^\/(conta|auth)(\/|$)/.test(pathname)} /></li>
      </ul>
    </nav>
  );
};

export default BottomNav;
