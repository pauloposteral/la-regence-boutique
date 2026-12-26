import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import Price from "@/components/Price";
import RollingText from "@/components/motion/RollingText";
import PackPhoto from "@/components/product/PackPhoto";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { useProdutos } from "@/hooks/useProdutos";
import { useQuickBuy } from "@/hooks/useQuickBuy";
import { supabase } from "@/integrations/supabase/client";
import { adviceFor, missingForFree, regionOf, type Region } from "@/lib/cartAdvice";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { recallCep } from "@/lib/cepMemory";
import { land } from "@/lib/flight";
import { GRIND_LABELS, grindFromParam, weightLabel } from "@/lib/grind";
import { cartPixTotal, formatBRL, moneyValue } from "@/lib/money";
import { CLUB_ART, packArt } from "@/lib/packArt";
import { CART_SLUG } from "@/lib/quickBuy";
import { FREE_SHIPPING } from "@/lib/storeInfo";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

const COUPON_ERRORS: Record<string, string> = {
  invalido: "Este cupom não existe",
  expirado: "Este cupom já venceu",
  esgotado: "Este cupom já foi todo usado",
  valor_minimo: "O carrinho ainda não chegou ao valor mínimo deste cupom",
};

const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brown transition-colors hover:bg-cream-300";

const CartLine = ({ item, onClose }: { item: CartItem; onClose: () => void }) => {
  const { updateQuantity, removeItem } = useCart();
  const place = useRef<HTMLSpanElement>(null);
  // The pack that was put in the cart lands on its own line; the others find nothing in the air.
  useLayoutEffect(() => { land(place.current, place.current?.closest('[role="dialog"]') ?? null, item.slug); }, [item.slug, item.quantidade]);
  const unit = item.precoPromocional ?? item.preco;
  const grind = grindFromParam(item.moagem ?? null);
  const details = [grind && GRIND_LABELS[grind], item.peso && weightLabel(item.peso)].filter(Boolean).join(", ");

  return (
    <li className="flex gap-3.5 py-3">
      <Link to={`/cafe/${item.slug}`} onClick={onClose} aria-label={`Ver ${item.nome}`} className={cn("block h-[5.5rem] w-20 shrink-0 rounded-2xl p-1.5", TONES[packArt(item.slug)?.ground ?? "plum"].ground)}>
        <span ref={place} className="block h-full"><PackPhoto slug={item.slug} photo={item.imagemUrl} sizes="5rem" /></span>
      </Link>
      <div className="flex min-w-0 flex-1 flex-col font-body">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 leading-snug">
            <Link to={`/cafe/${item.slug}`} onClick={onClose} className="type-name text-plum hover:underline">{coffeeName(item.nome)}</Link>
            {details && <p className="text-[0.875rem] text-muted-foreground">{details}</p>}
          </div>
          <button type="button" aria-label={`Remover ${item.nome}`} onClick={() => { removeItem(item.produtoId, item.varianteId); toast.success(`${item.nome} saiu do carrinho`); }} className={`${iconButton} -mr-2 -mt-2 hover:text-destructive`}>
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center rounded-full border border-cream-500 bg-card">
            <button type="button" aria-label="Diminuir quantidade" onClick={() => updateQuantity(item.produtoId, item.varianteId, item.quantidade - 1)} className={iconButton}><Minus className="h-4 w-4" /></button>
            <span className="w-6 text-center text-base tabular-nums text-brown-dark" aria-live="polite">{item.quantidade}</span>
            <button type="button" aria-label="Aumentar quantidade" onClick={() => updateQuantity(item.produtoId, item.varianteId, item.quantidade + 1)} className={iconButton}><Plus className="h-4 w-4" /></button>
          </div>
          <RollingText value={formatBRL(unit * item.quantidade)} className="type-name tabular-nums text-plum" />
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

/** One line of advice, only when it is good for who buys (see `adviceFor`). Touching it does it. */
const Advice = ({ region, onClose }: { region: Region; onClose: () => void }) => {
  const { items, subtotal, desconto, updateQuantity } = useCart();
  const { data: products = [] } = useProdutos();
  const advice = adviceFor(items, subtotal, desconto, region, (item) => products.find((product) => product.id === item.produtoId)?.estoque ?? 0);
  const look = "flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left font-body text-[15px] leading-snug transition-transform active:scale-[0.99]";

  if (advice?.kind === "freeShipping") {
    const { item, packs, cost } = advice;
    return (
      <button type="button" onClick={() => updateQuantity(item.produtoId, item.varianteId, item.quantidade + packs)} className={cn(look, "bg-leaf text-cream-100")}>
        <span className="block h-12 w-9 shrink-0"><PackPhoto slug={item.slug} photo={item.imagemUrl} sizes="3rem" /></span>
        <span className="min-w-0 flex-1"><strong className="block font-semibold text-label">Mais {packs === 1 ? "um" : "dois"} {coffeeName(item.nome)} e o frete é grátis</strong>{formatBRL(cost)}{region === "saoPaulo" ? ", para São Paulo" : ", para todo o Brasil"}</span>
        <Plus className="h-6 w-6 shrink-0 text-label" aria-hidden="true" />
      </button>
    );
  }
  if (advice?.kind === "club") {
    return (
      <Link to="/assinatura" onClick={onClose} className={cn(look, "bg-cherry text-cream-100")}>
        <span className="block h-12 w-14 shrink-0"><PackPhoto art={CLUB_ART} sizes="4rem" /></span>
        <span className="min-w-0 flex-1"><strong className="block font-semibold text-label">No Clube sai por {formatBRL(advice.price)}</strong>A mesma quantidade, todo mês, com o frete</span>
        <ArrowRight className="h-5 w-5 shrink-0 text-label" aria-hidden="true" />
      </Link>
    );
  }
  const other = sortForStorefront(products.filter((product) => isAvailable(product) && isCoffee(product) && !items.some((item) => item.produtoId === product.id)))[0];
  if (!other) return null;
  const tone = TONES[packArt(other.slug)?.ground ?? "plum"];
  return (
    <Link to={`/cafe/${other.slug}`} onClick={onClose} className={cn(look, tone.ground, tone.text)}>
      <span className="block h-12 w-9 shrink-0"><PackPhoto slug={other.slug} photo={other.imagens?.[0]?.url} sizes="3rem" /></span>
      <span className="min-w-0 flex-1"><strong className={cn("block font-semibold", tone.title)}>Prove também o {coffeeName(other.nome)}</strong>{formatBRL(other.preco_promocional ?? other.preco)}</span>
      <ArrowRight className={cn("h-5 w-5 shrink-0", tone.title)} aria-hidden="true" />
    </Link>
  );
};

/** The cart: what is in it, what is worth changing and the way to pay, all in one screen. */
const CartDrawer = () => {
  const { items, isOpen, closeCart, subtotal, desconto, cupomTipo } = useCart();
  const quickBuy = useQuickBuy();
  const region = regionOf(recallCep());
  const total = Math.max(0, subtotal - desconto);
  const missing = missingForFree(subtotal, desconto, region);
  const freeShipping = missing === 0 || cupomTipo === "frete_gratis";
  const place = region === "saoPaulo" ? "em São Paulo" : "no Brasil todo";

  const pay = () => { closeCart(); quickBuy.open({ slug: CART_SLUG }, 1); };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) closeCart(); }}>
      {isOpen && (
        <SheetContent aria-describedby={undefined} className="flex w-full max-w-md flex-col gap-0 bg-background p-0 sm:max-w-md [&>button]:hidden">
          <div className="on-dark flex shrink-0 items-center justify-between bg-plum py-2.5 pl-5 pr-3">
            <SheetTitle className="type-sub !text-[1.625rem] font-normal text-label">Seu carrinho</SheetTitle>
            <button type="button" aria-label="Fechar carrinho" onClick={closeCart} className="flex h-11 w-11 items-center justify-center rounded-full text-label transition-colors hover:bg-white/10"><X className="h-6 w-6" /></button>
          </div>

          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <TiaoPose pose="ouvir" size={136} />
              <p className="type-sub mt-4 text-plum">Ainda não tem café aqui</p>
              <p className="mt-1 font-body text-base text-brown">Escolha um para começar, ou receba todo mês pelo Clube.</p>
              <div className="mt-7 flex w-full flex-col gap-3">
                <Button asChild size="lg" onClick={closeCart}><Link to="/cafes">Ver os cafés</Link></Button>
                <Button asChild variant="outline" size="lg" onClick={closeCart}><Link to="/assinatura">Conhecer o Clube</Link></Button>
              </div>
            </div>
          ) : (
            <>
              <div className="stamp-foot shrink-0 bg-marigold px-5 pb-4 pt-2.5 font-body text-[15px] text-plum">
                <p aria-live="polite">{freeShipping ? <strong className="font-semibold">Frete grátis {place}</strong> : <>Faltam <strong className="font-semibold">{formatBRL(missing)}</strong> para o frete grátis {place}</>}</p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-plum/20" aria-hidden="true">
                  <div className="h-full rounded-full bg-plum transition-[width] duration-500" style={{ width: `${freeShipping ? 100 : Math.max(4, 100 - (missing / FREE_SHIPPING[region]) * 100)}%` }} />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
                <ul className="divide-y divide-cream-500">
                  {items.map((item) => <CartLine key={`${item.produtoId}-${item.varianteId}`} item={item} onClose={closeCart} />)}
                </ul>
              </div>

              <div className="shrink-0 space-y-2 border-t border-cream-500 bg-background px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
                <Advice region={region} onClose={closeCart} />
                <CouponField />
                <div className="flex items-end justify-between gap-4 font-body text-brown">
                  <p className="text-[15px] leading-snug">
                    {desconto > 0 && <span className="block">Com o cupom, menos {formatBRL(desconto)}</span>}
                    <span className="block font-semibold text-gold-ink">{formatBRL(cartPixTotal(subtotal, desconto))} no Pix</span>
                  </p>
                  <Price value={total} className="text-[2rem] leading-none text-plum" />
                </div>
                <Button size="lg" onClick={pay} className="w-full">Comprar <ArrowRight /></Button>
              </div>
            </>
          )}
        </SheetContent>
      )}
    </Sheet>
  );
};

export default CartDrawer;
