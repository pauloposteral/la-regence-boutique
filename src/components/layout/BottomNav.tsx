import { formatItemCount } from "@/lib/cartSanitize";
import { Link, useLocation } from "react-router-dom";
import { Home, Coffee, PackageOpen, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

const navItems = [
  { icon: Home, label: "Início", href: "/" },
  { icon: Coffee, label: "Cafés", href: "/cafes" },
  { icon: PackageOpen, label: "Clube", href: "/assinatura" },
  { icon: ShoppingBag, label: "Carrinho", href: "__cart__" },
  { icon: User, label: "Conta", href: "/conta" },
];

const BottomNav = () => {
  const location = useLocation();
  const { totalItems, openCart, isOpen: isCartOpen } = useCart();

  if (/^\/(admin|checkout)(\/|$)/.test(location.pathname)) return null;
  if (isCartOpen) return null;

  return (
    <nav aria-label="Atalhos" className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-cream-50/90 backdrop-blur-2xl border-t border-cream-400/60 pb-safe">
      <div className="flex items-center justify-around h-14">
        {navItems.map(({ icon: Icon, label, href }) => {
          const isCart = href === "__cart__";
          const isActive = !isCart && location.pathname === href;

          if (isCart) {
            return (
              <button
                key={label}
                onClick={openCart}
                className="flex flex-col items-center gap-0.5 relative text-brown min-w-[44px] min-h-[44px] justify-center"
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {totalItems > 0 && (
                    <span
                      key={totalItems}
                      className="absolute -top-1.5 -right-2 h-[18px] min-w-[18px] bg-gold text-brown-deep text-[11px] font-bold rounded-full flex items-center justify-center badge-bounce"
                    >
                      {formatItemCount(totalItems)}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-body">{label}</span>
              </button>
            );
          }

          return (
            <Link
              key={label}
              to={href}
              className={`flex flex-col items-center gap-0.5 transition-colors min-w-[44px] min-h-[44px] justify-center ${
                isActive ? "text-gold-ink font-semibold" : "text-brown"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-body">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
