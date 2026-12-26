import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useProdutos } from "@/hooks/useProdutos";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { formatItemCount } from "@/lib/cartSanitize";
import { SEARCH_FROM } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import NavIcon from "./NavIcon";
import ShopFlyout from "./ShopFlyout";
import StoreMenu from "./StoreMenu";

const iconButton = "nav-icon relative inline-flex h-11 w-11 items-center justify-center rounded-full text-label transition-colors hover:bg-white/10";

/**
 * The top of the pack: the aubergine ground with the crest of the house in the middle, the original art with its ornaments and whole
 * (Paulo, 25/12/2026: "a logo precisa ser a original"). Menu on one side, account and bag on the other, as the store always had.
 */
const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { totalItems, openCart } = useCart();
  const { user } = useAuth();
  const { data: products = [] } = useProdutos();
  const navigate = useNavigate();

  return (
    <>
      <header className="on-dark sticky top-0 z-40 h-[var(--header)] shrink-0 bg-plum shadow-[0_10px_30px_-18px_hsl(var(--scrim)/0.9)]">
        <div className="mx-auto grid h-full max-w-[90rem] grid-cols-[1fr_auto_1fr] items-center gap-3 px-2 lg:px-[4.5vw]">
          <div className="flex items-center">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Menu" aria-haspopup="dialog" aria-expanded={menuOpen} className={cn(iconButton, "lg:hidden")}><NavIcon name="menu" /></button>
            <ShopFlyout />
          </div>

          <Link to="/" className="rounded-2xl" aria-label="La Regence, página inicial">
            <img src="/images/logo/la-regence-original-240.webp" srcSet="/images/logo/la-regence-original-240.webp 240w, /images/logo/la-regence-original-480.webp 480w" sizes="(min-width: 1024px) 104px, 82px" alt="" fetchPriority="high" width={1920} height={1661} className="h-[4.4rem] w-auto low:h-[3.25rem] lg:h-[5.6rem]" />
          </Link>

          <div className="flex items-center justify-end lg:gap-1">
            <a href={CAFETERIA_ORDER_URL} className="mr-4 hidden min-h-11 items-center border-b-2 border-transparent font-body text-[17px] font-medium text-cream-200 transition-colors hover:border-marigold hover:text-white xl:inline-flex">Pedir na cafeteria</a>
            {products.length > SEARCH_FROM && <button type="button" onClick={() => navigate("/cafes#buscar")} aria-label="Buscar" className={iconButton}><NavIcon name="lupa" /></button>}
            <Link to={user ? "/conta" : "/auth"} aria-label={user ? "Minha conta" : "Entrar"} className={iconButton}><NavIcon name="conta" /></Link>
            <button type="button" onClick={openCart} aria-label={totalItems > 0 ? `Carrinho, ${totalItems} ${totalItems === 1 ? "item" : "itens"}` : "Carrinho"} className={iconButton}>
              <NavIcon name="sacola" />
              {totalItems > 0 && <span key={totalItems} aria-hidden="true" className="badge-bounce absolute -right-0.5 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-xs font-bold text-brown-deep ring-2 ring-plum">{formatItemCount(totalItems)}</span>}
            </button>
          </div>
        </div>
      </header>
      <StoreMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  );
};

export default Header;
