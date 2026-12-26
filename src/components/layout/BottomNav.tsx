import { Link, useLocation } from "react-router-dom";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";
import { useCart } from "@/contexts/CartContext";
import { formatItemCount } from "@/lib/cartSanitize";
import { hidesTiao } from "@/lib/tiaoGuide";
import { cn } from "@/lib/utils";
import NavIcon, { type NavIconName } from "./NavIcon";

const itemClass = "nav-icon relative flex min-h-[4rem] w-full flex-col items-center justify-center gap-1 pt-1.5 font-body text-[13px] leading-none transition-colors duration-200";
const resting = "text-cream-300";
/** The chosen place: the icon lights up and a marigold tab marks it at the top, where the thumb does not cover it. */
const chosen = "nav-icon-on font-semibold text-white before:absolute before:top-0 before:h-1 before:w-9 before:rounded-b-full before:bg-marigold";

const PlaceLink = ({ icon, label, to, active }: { icon: NavIconName; label: string; to: string; active: boolean }) => (
  <Link to={to} aria-current={active ? "page" : undefined} className={cn(itemClass, active ? chosen : resting)}><NavIcon name={icon} /> {label}</Link>
);

/** The store at the thumb, on the foot of the pack. The crest at the top already leads home, so the first place is what the store sells. */
const BottomNav = () => {
  const { pathname } = useLocation();
  const { totalItems, openCart, isOpen: cartOpen } = useCart();

  if (/^\/(admin|checkout)(\/|$)/.test(pathname) || cartOpen) return null;

  return (
    <nav data-bar aria-label="Atalhos" className="on-dark fixed inset-x-0 bottom-0 z-40 pb-safe lg:hidden">
      <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-t-[1.75rem] bg-plum shadow-[0_-10px_30px_-12px_hsl(var(--scrim)/0.7)] ring-1 ring-white/10" />
      <ul className="grid grid-cols-5 px-1">
        <li><PlaceLink icon="cafes" label="Cafés" to="/cafes" active={/^\/cafes?(\/|$)/.test(pathname)} /></li>
        <li><PlaceLink icon="clube" label="Clube" to="/assinatura" active={pathname.startsWith("/assinatura")} /></li>
        <li>
          {hidesTiao(pathname) ? null : (
            <button type="button" onClick={openTiao} aria-label="Perguntar ao Tião" className={cn(itemClass, resting)}>
              <span className="absolute -top-6 isolate block h-[3.75rem] w-[3.75rem] overflow-hidden rounded-full bg-marigold ring-[3px] ring-marigold"><TiaoPose pose="rosto" size={60} className="peeks h-full w-full rounded-full object-cover" /></span>
              <span className="mt-[2.05rem]">Tião</span>
            </button>
          )}
        </li>
        <li>
          <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={cn(itemClass, resting)}>
            <span className="relative">
              <NavIcon name="sacola" />
              {totalItems > 0 && <span key={totalItems} className="badge-bounce absolute -right-2.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-xs font-bold text-brown-deep ring-2 ring-plum">{formatItemCount(totalItems)}</span>}
            </span>
            Carrinho
          </button>
        </li>
        <li><PlaceLink icon="conta" label="Conta" to="/conta" active={/^\/(conta|auth)(\/|$)/.test(pathname)} /></li>
      </ul>
    </nav>
  );
};

export default BottomNav;
