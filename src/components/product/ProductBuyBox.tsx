import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import ActionBar from "@/components/album/ActionBar";
import BackInStockNotify from "@/components/product/BackInStockNotify";
import FavoriteButton from "@/components/product/FavoriteButton";
import PackPicker from "@/components/product/PackPicker";
import ShippingCalculator from "@/components/product/ShippingCalculator";
import RowLink from "@/components/RowLink";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { MonthlyOffer, PurchaseMode, type Mode } from "@/components/product/PurchaseMode";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import type { Produto } from "@/hooks/useProdutos";
import { isCoffee } from "@/lib/catalog";
import { choicePill } from "@/lib/choice";
import { CLUB_FROM_PRICE, CLUB_PLANS, PACK_GRAMS, clubLink } from "@/lib/clubPlans";
import { GRIND_LABELS, grindFromParam, weightLabel, type Grind } from "@/lib/grind";
import { cartPixTotal, formatBRL, safePixPrice, variantPromo } from "@/lib/money";
import { listNotes } from "@/lib/notes";
import { packOffers } from "@/lib/packOffers";
import { CLUB_PHOTO } from "@/lib/productPhotos";

interface Variant { id: string; moagem: Grind; peso: number; preco: number; estoque: number }

interface ProductBuyBoxProps {
  product: Produto & { variantes: Variant[] };
}

/** The customer knows the coffee maker, not the grind: that is what each choice is called. */
const GRIND_FOR: Record<Grind, string> = {
  graos: "Em grãos", grossa: "Prensa francesa", media: "Coador ou V60", fina: "Espresso ou italiana", extra_fina: "Café turco",
};
const GRIND_ICONS: Record<Grind, StoreIconName> = { graos: "grao", grossa: "prensa", media: "coador", fina: "espresso", extra_fina: "moido" };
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
  const offers = packOffers(current, stock);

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

  const monthlyFrom = CLUB_PLANS[0];

  return (
    <div>
      <Link to="/cafes" className="inline-flex min-h-8 items-center font-body text-sm font-semibold text-gold-ink underline-offset-4 hover:underline lg:text-base">Cafés da nossa torrefação</Link>
      <h1 className="mt-1 font-display text-[clamp(2.5rem,11.5vw,4rem)] leading-[0.98] text-brown-dark lg:text-[clamp(3.25rem,5vw,5.5rem)]">{product.nome}</h1>
      {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
        <p className="mt-2 font-body text-lg leading-snug text-brown lg:mt-4 lg:text-xl">Notas de {listNotes(product.notas_sensoriais)}</p>
      )}

      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-body lg:mt-6">
        {promo != null && promo !== price && <span className="text-lg text-muted-foreground line-through">{formatBRL(price)}</span>}
        <span className="font-display text-3xl tabular-nums text-brown-dark lg:text-5xl">{formatBRL(current)}</span>
        <span className="text-base text-gold-ink">{formatBRL(pix)} no Pix, 10% a menos</span>
      </p>

      {inClub && Number.isFinite(current) && <PurchaseMode mode={mode} onChange={setMode} price={current} />}

      {grinds.length > 0 && grind && (
        <fieldset className="mt-6 lg:mt-8">
          <legend className="font-body text-base font-semibold text-brown-dark">Como você prepara?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {grinds.map((item) => (
              <label key={item} className={choicePill(item === grind, "gap-2 py-1 pl-2")}>
                <input type="radio" name="moagem" value={item} aria-label={item === "graos" ? "Em grãos, para moer em casa" : `${GRIND_FOR[item]}, moagem ${GRIND_LABELS[item]}`} checked={item === grind} onChange={() => setChosenGrind(item)} className="sr-only" />
                <StoreIcon name={GRIND_ICONS[item]} className="h-9 w-9" /> {GRIND_FOR[item]}
              </label>
            ))}
          </div>
          <p className="mt-2.5 font-body text-[15px] text-muted-foreground">{grind === "graos" ? "Vai inteiro, para você moer na hora." : `A gente mói para você: moagem ${GRIND_LABELS[grind].toLowerCase()}.`}</p>
        </fieldset>
      )}

      {weights.length > 1 && (
        <fieldset className="mt-6">
          <legend className="font-body text-base font-semibold text-brown-dark">Tamanho</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {weights.map((item) => (
              <label key={item} className={choicePill(item === weight)}>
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
          {offers.length > 1 && <PackPicker offers={offers} quantity={quantity} onChange={setQuantity} />}
          <div className="mt-4 flex items-center gap-3 lg:mt-6">
            <div className="flex shrink-0 items-center rounded-full border border-cream-600 bg-card">
              <Button variant="ghost" size="icon" aria-label="Diminuir quantidade" disabled={quantity <= 1} onClick={() => setQuantity((n) => Math.max(1, n - 1))}><Minus /></Button>
              <span className="w-7 text-center font-body text-base tabular-nums" aria-live="polite">{quantity}</span>
              <Button variant="ghost" size="icon" aria-label="Aumentar quantidade" disabled={quantity >= stock} onClick={() => setQuantity((n) => Math.min(stock, n + 1))}><Plus /></Button>
            </div>
            <Button size="lg" onClick={add} className="hidden flex-1 lg:inline-flex">Adicionar ao carrinho</Button>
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
          : available ? <Button onClick={add}>Adicionar</Button>
          : <Button asChild variant="outline"><Link to="/cafes">Ver outros</Link></Button>}
      </ActionBar>
    </div>
  );
};

export default ProductBuyBox;
