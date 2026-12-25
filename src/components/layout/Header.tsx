import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useProdutos } from "@/hooks/useProdutos";
import { formatItemCount } from "@/lib/cartSanitize";
import { SEARCH_FROM } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import StoreMenu from "./StoreMenu";
import { MAIN_LINKS } from "./storeLinks";

/** Past this point the photo is no longer behind the header. */
const SOLID_AFTER_PX = 24;

interface HeaderProps {
  /** The page opens with a photo up to the top edge: the header stays over it until the page moves. */
  overPhoto?: boolean;
}

const Header = ({ overPhoto = false }: HeaderProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moved, setMoved] = useState(false);
  const { totalItems, openCart } = useCart();
  const { user } = useAuth();
  const { data: products = [] } = useProdutos();
  const navigate = useNavigate();

  useEffect(() => {
    const follow = () => setMoved(window.scrollY > SOLID_AFTER_PX);
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  const clear = overPhoto && !moved;
  const roundButton = cn(
    "relative inline-flex h-11 min-w-11 items-center justify-center rounded-full border text-brown-dark transition-colors",
    clear ? "border-white/60 bg-background/90 lg:border-transparent lg:bg-transparent lg:hover:bg-cream-300" : "border-cream-500 hover:bg-cream-300 lg:border-transparent",
  );

  return (
    <>
      <header className={cn(
        "inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-200",
        overPhoto ? "fixed" : "sticky",
        clear ? "border-b border-transparent" : "border-b border-cream-400 bg-background",
      )}>
        <div className={cn("flex items-center justify-between gap-4 px-5 transition-[height] duration-200 lg:px-[4.5vw]", clear ? "h-[5.5rem] lg:h-28" : "h-16 lg:h-20")}>
          <Link to="/" className="shrink-0 rounded-md" aria-label="La Regence, página inicial">
            <img
              src="/images/logo-laregence-480.webp"
              alt=""
              width={480}
              height={415}
              className={cn("w-auto transition-[height] duration-200", clear ? "h-[3.75rem] drop-shadow-[0_2px_10px_rgb(255_247_224/0.75)] lg:h-20" : "h-11 lg:h-14")}
            />
          </Link>

          <div className="flex items-center gap-2 lg:gap-1">
            <nav aria-label="Loja" className="mr-3 hidden items-center gap-6 lg:flex xl:gap-8">
              {MAIN_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={({ isActive }) => cn("whitespace-nowrap border-b-2 py-2 font-body text-base font-medium text-brown-dark transition-colors hover:border-gold", isActive ? "border-gold" : "border-transparent")}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            {products.length > SEARCH_FROM && (
              <button type="button" onClick={() => navigate("/cafes#buscar")} aria-label="Buscar" className={cn(roundButton, "hidden lg:inline-flex")}><Search className="h-5 w-5" /></button>
            )}
            <Link to={user ? "/conta" : "/auth"} aria-label={user ? "Minha conta" : "Entrar"} className={cn(roundButton, "hidden lg:inline-flex")}><User className="h-5 w-5" /></Link>
            <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={roundButton}>
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span key={totalItems} aria-hidden="true" className="badge-bounce absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-brown-deep">{formatItemCount(totalItems)}</span>
              )}
            </button>
            <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen} className={cn(roundButton, "gap-2 pl-4 pr-3.5 font-body text-base font-semibold lg:hidden")}>
              Menu <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <StoreMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  );
};

export default Header;
