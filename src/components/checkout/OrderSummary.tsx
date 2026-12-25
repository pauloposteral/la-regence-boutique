import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { CartItem } from "@/contexts/CartContext";
import { GRIND_LABELS, grindFromParam } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { thumbnail } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  discount: number;
  coupon: string | null;
  freeShippingCoupon: boolean;
  shipping: number | null;
  pixDiscount: number;
  total: number;
}

const Line = ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 ${strong ? "border-t border-cream-500 pt-3 text-xl font-semibold text-brown-dark" : ""}`}>
    <dt>{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

/** On the phone, one line above the form with the total, which opens; on the computer, always open at the side. */
const OrderSummary = ({ items, subtotal, discount, coupon, freeShippingCoupon, shipping, pixDiscount, total }: OrderSummaryProps) => {
  const [open, setOpen] = useState(false);
  return (
  <section aria-label="Resumo do pedido" className="order-first border-y border-cream-500 lg:sticky lg:top-28 lg:order-none lg:border-y-0 lg:border-l lg:pl-10">
    <h2 className="hidden font-display text-3xl text-brown-dark lg:block lg:text-3xl">Seu pedido</h2>
    <button type="button" aria-expanded={open} aria-controls="checkout-summary" onClick={() => setOpen(!open)} className="flex min-h-[3.25rem] w-full items-center justify-between gap-3 font-body text-base font-semibold text-brown-dark lg:hidden">
      <span className="flex items-center gap-2">Seu pedido <ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} aria-hidden="true" /></span>
      <span className="tabular-nums">{formatBRL(total)}</span>
    </button>
    <div id="checkout-summary" className={cn("pb-5 lg:block lg:pb-0", !open && "hidden")}>
    <ul className="space-y-4 lg:mt-5">
      {items.map((item) => {
        const grind = grindFromParam(item.moagem ?? null);
        return (
          <li key={`${item.produtoId}-${item.varianteId}`} className="flex gap-4 font-body">
            {item.imagemUrl && <img src={thumbnail(item.imagemUrl)} alt="" width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-lg bg-photo object-cover object-[50%_80%]" />}
            <div className="min-w-0 flex-1 leading-snug">
              <p className="text-base font-medium text-brown-dark">{item.nome}</p>
              <p className="text-sm text-muted-foreground">{grind ? `${GRIND_LABELS[grind]}, ` : ""}{item.quantidade} {item.quantidade === 1 ? "unidade" : "unidades"}</p>
            </div>
            <span className="text-base tabular-nums text-brown-dark">{formatBRL((item.precoPromocional ?? item.preco) * item.quantidade)}</span>
          </li>
        );
      })}
    </ul>
    <dl className="mt-5 space-y-2 border-t border-cream-500 pt-4 font-body text-base text-brown">
      <Line label="Produtos" value={formatBRL(subtotal)} />
      {discount > 0 && <Line label={`Cupom ${coupon ?? ""}`} value={`-${formatBRL(discount)}`} />}
      {freeShippingCoupon && <Line label={`Cupom ${coupon ?? ""}`} value="Frete grátis" />}
      <Line label="Frete" value={shipping == null ? "Falta o CEP" : shipping === 0 ? "Grátis" : formatBRL(shipping)} />
      {pixDiscount > 0 && <Line label="Desconto no Pix" value={`-${formatBRL(pixDiscount)}`} />}
      <Line label={shipping == null ? "Total sem frete" : "Total"} value={formatBRL(total)} strong />
    </dl>
    </div>
  </section>
  );
};

export default OrderSummary;
