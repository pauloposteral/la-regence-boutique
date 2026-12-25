import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { GRIND_LABELS, grindFromParam, weightLabel } from "@/lib/grind";
import { cartPixTotal, formatBRL, moneyValue } from "@/lib/money";
import { FREE_SHIPPING } from "@/lib/storeInfo";
import CrossSellProducts from "./CrossSellProducts";

const COUPON_ERRORS: Record<string, string> = {
  invalido: "Este cupom não existe",
  expirado: "Este cupom já venceu",
  esgotado: "Este cupom já foi todo usado",
  valor_minimo: "O carrinho ainda não chegou ao valor mínimo deste cupom",
};

const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brown transition-colors hover:bg-cream-300";

const CartLine = ({ item, onClose }: { item: CartItem; onClose: () => void }) => {
  const { updateQuantity, removeItem } = useCart();
  const unit = item.precoPromocional ?? item.preco;
  const grind = grindFromParam(item.moagem ?? null);
  const details = [grind && GRIND_LABELS[grind], item.peso && weightLabel(item.peso)].filter(Boolean).join(", ");

  return (
    <li className="flex gap-4 py-5">
      <Link to={`/cafe/${item.slug}`} onClick={onClose} className="h-[100px] w-20 shrink-0 overflow-hidden rounded-xl bg-cream-300">
        {item.imagemUrl && <img src={item.imagemUrl} alt="" width={80} height={100} loading="lazy" className="h-full w-full object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col font-body">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 leading-snug">
            <Link to={`/cafe/${item.slug}`} onClick={onClose} className="font-display text-lg font-semibold text-brown-dark hover:underline">{item.nome}</Link>
            {details && <p className="text-sm text-muted-foreground">{details}</p>}
          </div>
          <button type="button" aria-label={`Remover ${item.nome}`} onClick={() => { removeItem(item.produtoId, item.varianteId); toast.success(`${item.nome} saiu do carrinho`); }} className={`${iconButton} -mr-2 -mt-2 hover:text-destructive`}>
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center rounded-full border border-cream-500">
            <button type="button" aria-label="Diminuir quantidade" onClick={() => updateQuantity(item.produtoId, item.varianteId, item.quantidade - 1)} className={iconButton}><Minus className="h-4 w-4" /></button>
            <span className="w-6 text-center text-base tabular-nums text-brown-dark" aria-live="polite">{item.quantidade}</span>
            <button type="button" aria-label="Aumentar quantidade" onClick={() => updateQuantity(item.produtoId, item.varianteId, item.quantidade + 1)} className={iconButton}><Plus className="h-4 w-4" /></button>
          </div>
          <span className="text-base font-semibold tabular-nums text-brown-dark">{formatBRL(unit * item.quantidade)}</span>
        </div>
      </div>
    </li>
  );
};

const CouponField = () => {
  const { cupom, cupomTipo, desconto, subtotal, setCupom, setDesconto, setCupomTipo } = useCart();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const apply = async () => {
    const wanted = code.trim().toUpperCase();
    if (!wanted) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc("preview_coupon", { _codigo: wanted, _subtotal: subtotal });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      const type = row?.tipo === "frete_gratis" ? "frete_gratis" : "desconto";
      const value = row?.motivo === "ok" ? moneyValue(row.desconto) : 0;
      if (row?.motivo !== "ok" || (type === "desconto" && value <= 0)) { toast.error(COUPON_ERRORS[row?.motivo ?? ""] ?? COUPON_ERRORS.invalido); return; }
      setCupom(wanted);
      setDesconto(value);
      setCupomTipo(type);
      toast.success(type === "frete_gratis" ? "Cupom aplicado: frete grátis" : `Cupom aplicado: menos ${formatBRL(value)}`);
    } catch (cause: unknown) {
      console.error("[carrinho] cupom", cause);
      toast.error("Não deu para conferir o cupom agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  if (cupom) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-gold/15 pl-4 font-body text-[15px] text-brown-dark">
        <span>Cupom <strong className="font-semibold">{cupom}</strong>{cupomTipo === "frete_gratis" ? ", frete grátis" : `, menos ${formatBRL(desconto)}`}</span>
        <button type="button" aria-label="Remover cupom" onClick={() => { setCupom(null); setDesconto(0); setCupomTipo(null); }} className={iconButton}><X className="h-4 w-4" /></button>
      </div>
    );
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="min-h-11 font-body text-[15px] font-medium text-gold-ink underline underline-offset-4">Tenho um cupom</button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); void apply(); }} className="flex gap-2">
      <Input aria-label="Cupom de desconto" placeholder="Código do cupom" autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="h-12 bg-background font-body text-base uppercase md:text-base" />
      <Button type="submit" variant="outline" disabled={loading} className="h-12 shrink-0 px-5 text-base">{loading ? "Conferindo…" : "Aplicar"}</Button>
    </form>
  );
};

const CartDrawer = () => {
  const { items, isOpen, closeCart, subtotal, desconto, cupomTipo } = useCart();
  const total = Math.max(0, subtotal - desconto);
  // The base of free shipping is what is paid for the products, after the coupon.
  const missing = Math.max(0, FREE_SHIPPING.brazil - total);
  const freeShipping = missing === 0 || cupomTipo === "frete_gratis";

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) closeCart(); }}>
      {isOpen && (
        <SheetContent aria-describedby={undefined} className="flex w-full max-w-md flex-col gap-0 bg-cream-50 p-0 sm:max-w-md [&>button]:hidden">
          <div className="flex items-center justify-between border-b border-cream-400 py-3 pl-5 pr-3">
            <SheetTitle className="font-display text-2xl font-semibold text-brown-dark">Seu carrinho</SheetTitle>
            <button type="button" aria-label="Fechar carrinho" onClick={closeCart} className={iconButton}><X className="h-5 w-5" /></button>
          </div>

          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <TiaoPose pose="ouvir" size={136} />
              <p className="mt-4 font-display text-2xl font-semibold text-brown-dark">Ainda não tem café aqui</p>
              <p className="mt-1 font-body text-base text-brown">Escolha um para começar, ou receba todo mês pelo Clube.</p>
              <div className="mt-7 flex w-full flex-col gap-3">
                <Button asChild onClick={closeCart} className="min-h-[3.25rem] bg-gold text-base font-semibold text-brown-deep hover:bg-gold-light"><Link to="/cafes">Ver os cafés</Link></Button>
                <Button asChild variant="outline" onClick={closeCart} className="min-h-[3.25rem] text-base"><Link to="/assinatura">Conhecer o Clube</Link></Button>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-cream-400 bg-cream-200 px-5 py-3 font-body text-[15px] text-brown">
                {freeShipping
                  ? <p className="font-medium text-brown-dark">Seu frete é grátis.</p>
                  : <p>Faltam <strong className="font-semibold text-brown-dark">{formatBRL(missing)}</strong> para o frete grátis{total >= FREE_SHIPPING.saoPaulo ? ". Em SP já é grátis." : `. Em SP, a partir de ${formatBRL(FREE_SHIPPING.saoPaulo)}.`}</p>}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-400" aria-hidden="true">
                  <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${freeShipping ? 100 : Math.min(100, (total / FREE_SHIPPING.brazil) * 100)}%` }} />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-5">
                <ul className="divide-y divide-cream-400">
                  {items.map((item) => <CartLine key={`${item.produtoId}-${item.varianteId}`} item={item} onClose={closeCart} />)}
                </ul>
                <CrossSellProducts />
              </div>

              <div className="space-y-3 border-t border-cream-400 bg-cream-50 px-5 pb-safe pt-4 shadow-[0_-12px_32px_-20px_rgba(60,40,20,0.35)]">
                <CouponField />
                <div className="font-body leading-snug text-brown">
                  {desconto > 0 && <p className="flex justify-between text-[15px]"><span>Desconto do cupom</span><span className="tabular-nums">-{formatBRL(desconto)}</span></p>}
                  <p className="flex items-baseline justify-between text-brown-dark"><span className="text-base">Total dos produtos</span><strong className="text-2xl font-semibold tabular-nums">{formatBRL(total)}</strong></p>
                  <p className="text-right text-[15px] text-gold-ink">{formatBRL(cartPixTotal(subtotal, desconto))} no Pix</p>
                </div>
                <Button asChild size="lg" onClick={closeCart} className="mb-4 min-h-[3.5rem] w-full bg-gold text-base font-semibold text-brown-deep hover:bg-gold-light">
                  <Link to="/checkout">Finalizar compra <ArrowRight /></Link>
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      )}
    </Sheet>
  );
};

export default CartDrawer;
