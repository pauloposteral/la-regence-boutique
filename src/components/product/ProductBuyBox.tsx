import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import ActionBar from "@/components/album/ActionBar";
import BackInStockNotify from "@/components/product/BackInStockNotify";
import FavoriteButton from "@/components/product/FavoriteButton";
import GrindPicker from "@/components/product/GrindPicker";
import PackPicker from "@/components/product/PackPicker";
import QuantityStepper from "@/components/product/QuantityStepper";
import ShippingCalculator from "@/components/product/ShippingCalculator";
import Price from "@/components/Price";
import RowLink from "@/components/RowLink";
import { MonthlyOffer, PurchaseMode, type Mode } from "@/components/product/PurchaseMode";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useProductChoice, type ProductWithVariants } from "@/hooks/useProductChoice";
import { useQuickBuy } from "@/hooks/useQuickBuy";
import { isCoffee } from "@/lib/catalog";
import { choicePill } from "@/lib/choice";
import { CLUB_FROM_PRICE, CLUB_PLANS, PACK_GRAMS, clubLink } from "@/lib/clubPlans";
import { grindFromParam, weightLabel } from "@/lib/grind";
import { cartPixTotal, formatBRL, safePixPrice } from "@/lib/money";
import { listNotes } from "@/lib/notes";
import { CLUB_PHOTO } from "@/lib/productPhotos";

interface ProductBuyBoxProps {
  product: ProductWithVariants;
}

/** Everything needed to decide and buy: price, grind, quantity, delivery and the club as an alternative. */
const ProductBuyBox = ({ product }: ProductBuyBoxProps) => {
  const [params] = useSearchParams();
  const { addItem, openCart } = useCart();
  const quickBuy = useQuickBuy();
  const [mode, setMode] = useState<Mode>("uma_vez");
  const { grinds, grind, setGrind, weights, weight, setWeight, variant, quantity, setQuantity, price, promo, unitPrice: current, stock, available, offers, item } =
    useProductChoice(product, { grind: grindFromParam(params.get("moagem")) });
  const pix = safePixPrice(current);

  // The club sends packs of 250 g, so only this size can become a subscription from here.
  const inClub = available && isCoffee(product) && weight === PACK_GRAMS;
  const monthly = inClub && mode === "todo_mes";

  const priceIsRight = () => {
    if (Number.isFinite(current)) return true;
    toast.error("Este preço precisa ser corrigido. Fale com a gente antes de comprar.");
    return false;
  };
  const add = () => {
    if (!priceIsRight()) return;
    addItem(item);
    openCart();
  };
  const buyNow = () => { if (priceIsRight()) quickBuy.open({ slug: product.slug, grind, packs: quantity }, 1); };

  const monthlyFrom = CLUB_PLANS[0];

  return (
    <div>
      <Link to="/cafes" className="inline-flex min-h-11 items-center font-body text-sm font-semibold text-gold-ink underline-offset-4 hover:underline lg:text-base">Cafés da nossa torrefação</Link>
      <h1 className="mt-1 font-display text-[clamp(2.5rem,11.5vw,4rem)] leading-[0.98] text-brown-dark lg:text-[clamp(3.25rem,5vw,5.5rem)]">{product.nome}</h1>
      {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
        <p className="mt-2 font-body text-lg leading-snug text-brown lg:mt-4 lg:text-xl">Notas de {listNotes(product.notas_sensoriais)}</p>
      )}

      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-body lg:mt-6">
        {promo != null && promo !== price && <span className="text-lg text-muted-foreground line-through">{formatBRL(price)}</span>}
        <Price value={current} className="text-[2.35rem] text-brown-dark lg:text-6xl" />
        <span className="text-base text-gold-ink">{formatBRL(pix)} no Pix, 10% a menos</span>
      </p>

      {inClub && Number.isFinite(current) && <PurchaseMode mode={mode} onChange={setMode} price={current} />}

      {grinds.length > 0 && grind && <GrindPicker grinds={grinds} grind={grind} onChange={setGrind} />}

      {weights.length > 1 && (
        <fieldset className="mt-6">
          <legend className="font-body text-base font-semibold text-brown-dark">Tamanho</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {weights.map((item) => (
              <label key={item} className={choicePill(item === weight)}>
                <input type="radio" name="peso" value={item} checked={item === weight} onChange={() => setWeight(item)} className="sr-only" />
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
          {offers.length > 1 && <PackPicker offers={offers} quantity={quantity} onChange={setQuantity} />}
          <div className="mt-4 flex items-center gap-3 lg:mt-6">
            <QuantityStepper quantity={quantity} stock={stock} onChange={setQuantity} />
            <Button size="lg" onClick={buyNow} className="hidden flex-1 lg:inline-flex">Comprar agora</Button>
            <Button size="lg" variant="outline" onClick={add} className="flex-1 px-4 lg:flex-none lg:px-6"><ShoppingBag /> No carrinho</Button>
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
        <div className="mt-6 border-t border-cream-500">
          <RowLink to="/assinatura" photo={CLUB_PHOTO.url} title="Quer receber todo mês?" text={`Clube a partir de ${formatBRL(CLUB_FROM_PRICE)}, com frete incluído`} />
        </div>
      )}

      {available && !monthly && (
        <div className={isCoffee(product) && !inClub ? "" : "mt-6"}>
          <ShippingCalculator produtoId={product.id} varianteId={variant?.id || null} quantidade={quantity} precoUnitario={current} />
        </div>
      )}

      <ActionBar
        value={monthly ? `${formatBRL(monthlyFrom.price)} por mês` : formatBRL(current * quantity)}
        detail={monthly ? "1 pacote, frete incluído" : available ? `${formatBRL(cartPixTotal(current * quantity, 0))} no Pix` : "Sem estoque agora"}
      >
        {monthly ? <Button asChild><Link to={clubLink(monthlyFrom.tipo, product.slug, grind)}>Assinar</Link></Button>
          : available ? <Button onClick={buyNow}>Comprar</Button>
          : <Button asChild variant="outline"><Link to="/cafes">Ver outros</Link></Button>}
      </ActionBar>
    </div>
  );
};

export default ProductBuyBox;
