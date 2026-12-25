import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import BackInStockNotify from "@/components/product/BackInStockNotify";
import FavoriteButton from "@/components/product/FavoriteButton";
import ShippingCalculator from "@/components/product/ShippingCalculator";
import { MonthlyOffer, PurchaseMode, type Mode } from "@/components/product/PurchaseMode";
import StickyAddToCart from "@/components/product/StickyAddToCart";
import { listNotes } from "@/components/product/CoffeeCard";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import type { Produto } from "@/hooks/useProdutos";
import { isCoffee } from "@/lib/catalog";
import { CLUB_FROM_PRICE, PACK_GRAMS } from "@/lib/clubPlans";
import { GRIND_LABELS, grindFromParam, weightLabel, type Grind } from "@/lib/grind";
import { formatBRL, safePixPrice, variantPromo } from "@/lib/money";
import { cn } from "@/lib/utils";

interface Variant { id: string; moagem: Grind; peso: number; preco: number; estoque: number }

interface ProductBuyBoxProps {
  product: Produto & { variantes: Variant[] };
}

const GRIND_FOR: Record<Grind, string> = {
  graos: "para moer em casa", grossa: "prensa francesa", media: "coador e V60", fina: "espresso e italiana", extra_fina: "café turco",
};
const GRIND_ORDER = Object.keys(GRIND_LABELS) as Grind[];

/** Everything needed to decide and buy: price, grind, quantity, delivery and the club as an alternative. */
const ProductBuyBox = ({ product }: ProductBuyBoxProps) => {
  const [params] = useSearchParams();
  const { addItem, openCart } = useCart();
  const variants = product.variantes;
  const grinds = useMemo(() => GRIND_ORDER.filter((grind) => variants.some((v) => v.moagem === grind)), [variants]);

  const [chosenGrind, setChosenGrind] = useState<Grind | null>(() => grindFromParam(params.get("moagem")));
  const [chosenWeight, setChosenWeight] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState<Mode>("uma_vez");

  const grind = chosenGrind && grinds.includes(chosenGrind) ? chosenGrind : grinds[0] ?? null;
  const weights = [...new Set(variants.filter((v) => v.moagem === grind).map((v) => v.peso))].sort((a, b) => a - b);
  const weight = chosenWeight && weights.includes(chosenWeight) ? chosenWeight : weights[0] ?? null;
  const variant = variants.find((v) => v.moagem === grind && v.peso === weight);

  const price = variant?.preco ?? product.preco;
  let promo: number | undefined;
  try { promo = variantPromo(product.preco, product.preco_promocional, price); } catch { promo = NaN; }
  const current = promo ?? price;
  const pix = safePixPrice(current);
  // Every grind comes out of the same bags, so the product total is also a limit.
  const stock = Math.min(variant?.estoque ?? product.estoque, product.estoque);
  const available = stock > 0;

  // The club sends packs of 250 g, so only this size can become a subscription from here.
  const inClub = available && isCoffee(product) && weight === PACK_GRAMS;
  const monthly = inClub && mode === "todo_mes";

  const add = () => {
    if (!Number.isFinite(current)) { toast.error("Este preço precisa ser corrigido. Fale com a gente antes de comprar."); return; }
    if (quantity > stock) { toast.error(`Só temos ${stock} no estoque.`); return; }
    addItem({
      produtoId: product.id, varianteId: variant?.id, nome: product.nome, moagem: grind ?? undefined, peso: weight ?? undefined,
      preco: price, precoPromocional: promo, quantidade: quantity, imagemUrl: product.imagens?.[0]?.url, slug: product.slug,
    });
    openCart();
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold leading-tight text-brown-dark lg:text-5xl">{product.nome}</h1>
      {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
        <p className="mt-2 font-body text-lg text-brown">Notas de {listNotes(product.notas_sensoriais)}</p>
      )}

      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-body">
        {promo != null && promo !== price && <span className="text-lg text-muted-foreground line-through">{formatBRL(price)}</span>}
        <span className="text-4xl font-semibold tabular-nums text-brown-dark">{formatBRL(current)}</span>
        <span className="basis-full text-base text-gold-ink"><strong className="font-semibold">{formatBRL(pix)}</strong> no Pix, 10% a menos</span>
      </div>

      {inClub && Number.isFinite(current) && <PurchaseMode mode={mode} onChange={setMode} price={current} />}

      {grinds.length > 0 && (
        <fieldset className="mt-7">
          <legend className="font-body text-base font-semibold text-brown-dark">Como você quer o café?</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {grinds.map((item) => (
              <label key={item} className={cn("flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border-2 px-4 py-2 font-body leading-tight transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2", item === grind ? "border-gold bg-gold/10" : "border-cream-400 bg-card hover:border-gold/50")}>
                <input type="radio" name="moagem" value={item} checked={item === grind} onChange={() => setChosenGrind(item)} className="sr-only" />
                <span className="text-[15px] font-semibold text-brown-dark">{GRIND_LABELS[item]}</span>
                <span className="text-sm text-muted-foreground">{GRIND_FOR[item]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {weights.length > 1 && (
        <fieldset className="mt-6">
          <legend className="font-body text-base font-semibold text-brown-dark">Tamanho</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {weights.map((item) => (
              <label key={item} className={cn("flex min-h-11 cursor-pointer items-center rounded-full border-2 px-5 font-body text-[15px] font-medium", item === weight ? "border-gold bg-gold/10" : "border-cream-400 bg-card")}>
                <input type="radio" name="peso" value={item} checked={item === weight} onChange={() => setChosenWeight(item)} className="sr-only" />
                {weightLabel(item)}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {monthly ? (
        <MonthlyOffer slug={product.slug} grind={grind} />
      ) : available ? (
        <>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex shrink-0 items-center rounded-full border border-cream-500 bg-card">
              <Button variant="ghost" size="icon" aria-label="Diminuir quantidade" disabled={quantity <= 1} onClick={() => setQuantity((n) => Math.max(1, n - 1))}><Minus /></Button>
              <span className="w-7 text-center font-body text-base tabular-nums" aria-live="polite">{quantity}</span>
              <Button variant="ghost" size="icon" aria-label="Aumentar quantidade" disabled={quantity >= stock} onClick={() => setQuantity((n) => Math.min(stock, n + 1))}><Plus /></Button>
            </div>
            <Button size="lg" onClick={add} className="order-last min-h-[3.25rem] basis-full bg-gold sm:order-none sm:flex-1 sm:basis-auto text-base font-semibold text-brown-deep hover:bg-gold-light">Adicionar ao carrinho</Button>
            <FavoriteButton produtoId={product.id} />
          </div>
          {stock <= 5 && <p className="mt-3 font-body text-sm text-brown">{stock === 1 ? "Resta 1 unidade" : `Restam ${stock} unidades`} no estoque.</p>}
        </>
      ) : (
        <div className="mt-7 space-y-3">
          <p className="font-body text-base text-brown">Este café acabou. Deixe seu e-mail e a gente avisa quando chegar.</p>
          <BackInStockNotify produtoId={product.id} produtoNome={product.nome} />
        </div>
      )}

      {isCoffee(product) && !inClub && (
        <Link to="/assinatura" className="group mt-6 flex min-h-16 items-center justify-between gap-4 rounded-2xl bg-brown-deep px-5 py-4 font-body text-cream-100">
          <span className="text-[15px] leading-snug">
            <strong className="block font-semibold text-white">Quer receber todo mês?</strong>
            Clube a partir de {formatBRL(CLUB_FROM_PRICE)}, com frete grátis
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      )}

      {available && !monthly && (
        <div className="mt-6">
          <ShippingCalculator produtoId={product.id} varianteId={variant?.id || null} quantidade={quantity} precoUnitario={current} />
        </div>
      )}

      {available && !monthly && <StickyAddToCart productName={product.nome} price={current} pixPrice={pix} onAddToCart={add} />}
    </div>
  );
};

export default ProductBuyBox;
