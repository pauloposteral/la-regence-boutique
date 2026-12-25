import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useProdutos } from "@/hooks/useProdutos";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { formatItemCount } from "@/lib/cartSanitize";
import { SEARCH_FROM } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import StoreMenu from "./StoreMenu";
import { MAIN_LINKS } from "./storeLinks";

const iconButton = "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-dark transition-colors hover:bg-cream-300";

/** Menu on one side, the brand in the middle, account and bag on the other: the header the store always had. */
const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moved, setMoved] = useState(false);
  const { totalItems, openCart } = useCart();
  const { user } = useAuth();
  const { data: products = [] } = useProdutos();
  const navigate = useNavigate();

  useEffect(() => {
    const follow = () => setMoved(window.scrollY > 8);
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  return (
    <>
      <header className={cn("sticky top-0 z-40 h-[var(--header)] bg-background transition-shadow duration-200", moved && "shadow-[0_1px_0_hsl(var(--border)),0_8px_24px_-16px_hsl(var(--espresso)/0.35)]")}>
        <div className="mx-auto grid h-full max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center gap-3 px-2.5 lg:px-[4.5vw]">
          <div className="flex items-center">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Menu" aria-haspopup="dialog" aria-expanded={menuOpen} className={cn(iconButton, "lg:hidden")}><Menu className="h-6 w-6" strokeWidth={1.7} /></button>
            <nav aria-label="Loja" className="hidden items-center gap-6 lg:flex xl:gap-9">
              {MAIN_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={({ isActive }) => cn("whitespace-nowrap border-b-2 py-2 font-body text-[17px] font-medium text-brown-dark transition-colors hover:border-gold", isActive ? "border-gold" : "border-transparent")}>{link.label}</NavLink>
              ))}
            </nav>
          </div>

          <Link to="/" className="rounded-md" aria-label="La Regence, página inicial">
            <img src="/images/logo-laregence-480.webp" alt="" width={480} height={415} className="h-[3.35rem] w-auto lg:h-[4.25rem]" />
          </Link>

          <div className="flex items-center justify-end">
            <a href={CAFETERIA_ORDER_URL} className="mr-3 hidden min-h-11 items-center rounded-full border border-gold px-5 font-body text-base font-medium text-gold-ink transition-colors hover:bg-gold/15 xl:inline-flex">Pedir na cafeteria</a>
            {products.length > SEARCH_FROM && <button type="button" onClick={() => navigate("/cafes#buscar")} aria-label="Buscar" className={iconButton}><Search className="h-[22px] w-[22px]" strokeWidth={1.7} /></button>}
            <Link to={user ? "/conta" : "/auth"} aria-label={user ? "Minha conta" : "Entrar"} className={iconButton}><User className="h-[22px] w-[22px]" strokeWidth={1.7} /></Link>
            <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={iconButton}>
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.7} />
              {totalItems > 0 && <span key={totalItems} aria-hidden="true" className="badge-bounce absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-brown-deep">{formatItemCount(totalItems)}</span>}
            </button>
          </div>
        </div>
      </header>
      <StoreMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  );
};

export default Header;
