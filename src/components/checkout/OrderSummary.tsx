import type { CartItem } from "@/contexts/CartContext";
import { GRIND_LABELS, grindFromParam } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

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
  <div className={`flex justify-between gap-4 ${strong ? "border-t border-cream-400 pt-3 text-lg font-semibold text-brown-dark" : ""}`}>
    <dt>{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

const OrderSummary = ({ items, subtotal, discount, coupon, freeShippingCoupon, shipping, pixDiscount, total }: OrderSummaryProps) => (
  <section aria-label="Resumo do pedido" className="rounded-2xl border border-cream-400 bg-card p-5 lg:sticky lg:top-28 lg:p-6">
    <h2 className="font-display text-xl font-semibold text-brown-dark lg:text-xl">Seu pedido</h2>
    <ul className="mt-4 space-y-4">
      {items.map((item) => {
        const grind = grindFromParam(item.moagem ?? null);
        return (
          <li key={`${item.produtoId}-${item.varianteId}`} className="flex gap-4 font-body">
            {item.imagemUrl && <img src={item.imagemUrl} alt="" width={56} height={70} loading="lazy" className="h-[70px] w-14 shrink-0 rounded-lg bg-cream-200 object-cover" />}
            <div className="min-w-0 flex-1 leading-snug">
              <p className="text-[15px] font-medium text-brown-dark">{item.nome}</p>
              <p className="text-sm text-muted-foreground">{grind ? `${GRIND_LABELS[grind]}, ` : ""}{item.quantidade} {item.quantidade === 1 ? "unidade" : "unidades"}</p>
            </div>
            <span className="text-[15px] tabular-nums text-brown-dark">{formatBRL((item.precoPromocional ?? item.preco) * item.quantidade)}</span>
          </li>
        );
      })}
    </ul>
    <dl className="mt-5 space-y-2 border-t border-cream-400 pt-4 font-body text-[15px] text-brown">
      <Line label="Produtos" value={formatBRL(subtotal)} />
      {discount > 0 && <Line label={`Cupom ${coupon ?? ""}`} value={`-${formatBRL(discount)}`} />}
      {freeShippingCoupon && <Line label={`Cupom ${coupon ?? ""}`} value="Frete grátis" />}
      <Line label="Frete" value={shipping == null ? "Falta o CEP" : shipping === 0 ? "Grátis" : formatBRL(shipping)} />
      {pixDiscount > 0 && <Line label="Desconto no Pix" value={`-${formatBRL(pixDiscount)}`} />}
      <Line label={shipping == null ? "Total sem frete" : "Total"} value={formatBRL(total)} strong />
    </dl>
  </section>
);

export default OrderSummary;
