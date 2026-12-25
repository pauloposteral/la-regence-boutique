import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";

interface StickyAddToCartProps {
  productName: string;
  price: number;
  pixPrice: number;
  onAddToCart: () => void;
}

const SHOW_AFTER_PX = 900;

/** On the phone, the buy button stays at hand after the main one leaves the screen. */
const StickyAddToCart = ({ productName, price, pixPrice, onAddToCart }: StickyAddToCartProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 bottom-[var(--bottom-nav)] z-40 flex items-center justify-between gap-4 border-t border-cream-400 bg-cream-50 px-5 py-3 lg:hidden">
      <p className="min-w-0 font-body leading-tight">
        <span className="block truncate text-[15px] font-medium text-brown-dark">{productName}</span>
        <span className="text-sm text-gold-ink">{formatBRL(price)}, {formatBRL(pixPrice)} no Pix</span>
      </p>
      <Button onClick={onAddToCart} className="min-h-12 shrink-0 bg-gold px-6 text-base font-semibold text-brown-deep hover:bg-gold-light">Adicionar</Button>
    </div>
  );
};

export default StickyAddToCart;
