import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import ActionBar from "@/components/album/ActionBar";
import BackInStockNotify from "@/components/product/BackInStockNotify";
import FavoriteButton from "@/components/product/FavoriteButton";
import GrindPicker from "@/components/product/GrindPicker";
import LivePack from "@/components/motion/LivePack";
import PackPhoto from "@/components/product/PackPhoto";
import PackPicker from "@/components/product/PackPicker";
import PackStage from "@/components/stage/PackStage";
import StageSet from "@/components/stage/StageSet";
import { ON_SET, hasSet } from "@/lib/sets";
import QuantityStepper from "@/components/product/QuantityStepper";
import TableButton from "@/components/product/TableButton";
import Price from "@/components/Price";
import { MonthlyOffer, PurchaseMode, type Mode } from "@/components/product/PurchaseMode";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useProductChoice, type ProductWithVariants } from "@/hooks/useProductChoice";
import { useQuickBuy } from "@/hooks/useQuickBuy";
import { coffeeName, isCoffee } from "@/lib/catalog";
import { choicePill } from "@/lib/choice";
import { CLUB_FROM_PRICE, CLUB_PLANS, PACK_GRAMS, clubLink } from "@/lib/clubPlans";
import { grindFromParam, weightLabel } from "@/lib/grind";
import { cartPixTotal, formatBRL, safePixPrice } from "@/lib/money";
import { takeOff } from "@/lib/flight";
import { listNotes } from "@/lib/notes";
import { CLUB_ART, packArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface ProductBuyBoxProps {
  product: ProductWithVariants;
  /** Place of the first photo of the album, on the computer: the pack in three dimensions stands there and follows what is chosen here. */
  gallery?: HTMLElement | null;
}

/** Everything needed to decide and buy, in one screen: the pack, the price, the grind, the quantity and the club as an alternative. */
const ProductBuyBox = ({ product, gallery }: ProductBuyBoxProps) => {
  const [params] = useSearchParams();
  const { addItem, openCart } = useCart();
  const quickBuy = useQuickBuy();
  const [mode, setMode] = useState<Mode>("uma_vez");
  const { grinds, grind, setGrind, weights, weight, setWeight, quantity, setQuantity, price, promo, unitPrice: current, stock, available, offers, item } =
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
    takeOff(scene.current, product.slug);
    addItem(item);
    openCart();
  };
  const scene = useRef<HTMLDivElement>(null);
  const buyNow = () => { if (priceIsRight()) quickBuy.open({ slug: product.slug, grind, weight, packs: quantity }, 1); };

  const monthlyFrom = CLUB_PLANS[0];

  const art = packArt(product.slug);
  const tone = art ? TONES[art.ground] : { ground: "bg-label", title: "text-plum", text: "text-plum" };

  // On the phone the words are over the corner of the café; on the computer they are on the paper.
  const written = art && hasSet(art.ground) ? ON_SET : tone;

  const stage = <PackStage slug={product.slug} packs={monthly ? 1 : quantity} grind={grind} />;

  return (
    <div className="flex h-full flex-col lg:block lg:px-[4.5vw] lg:pb-6 lg:pt-6">
      {/* On the phone the coffee stands on its color beside the name and the price; on the computer the photo fills the other half of the page. */}
      <div data-stage className={cn("relative grid min-h-[9rem] mid:min-h-[auto] low:py-2 flex-1 grid-cols-[minmax(0,42fr)_minmax(0,58fr)] items-center gap-3 px-4 py-3 lg:block lg:min-h-0 lg:bg-transparent lg:p-0", tone.ground)}>
        {art && <StageSet tone={art.ground} wide className="lg:hidden" />}
        <div className="h-full min-h-0 lg:hidden"><div className="relative h-full"><div ref={scene} className="absolute inset-0"><LivePack rise slug={product.slug} photo={product.imagens?.[0]?.url} alt={product.imagens?.[0]?.alt_text || product.nome} eager sizes="45vw" />{stage}</div></div></div>
        {gallery && createPortal(stage, gallery)}
        <div className={cn("relative min-w-0 lg:text-brown", written.text)}>
          <h1 translate="no" className={cn("type-page normal-case !leading-[1.08] max-lg:!text-[2rem] mid:!text-[min(6.3vw,1.5rem)] lg:!text-[4rem] lg:text-plum", written.title)}>{coffeeName(product.nome)} <span className="whitespace-nowrap font-body text-[0.5em] font-semibold">{weight ? weightLabel(weight) : product.nome.slice(coffeeName(product.nome).length).trim()}</span></h1>
          {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
            <p className="mt-1 font-body text-[15px] leading-snug lg:mt-3 lg:text-xl">Notas de {listNotes(product.notas_sensoriais)}</p>
          )}
          <p className="mt-2 font-body leading-tight low:mt-1 lg:mt-3 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3">
            {promo != null && promo !== price && <span className="block text-[15px] line-through lg:text-lg">{formatBRL(price)}</span>}
            <Price value={current} className={cn("block text-[2.1rem] leading-none low:text-[1.75rem] lg:inline lg:text-5xl lg:text-plum", written.title)} />
            <span className="mt-1 block text-[15px] lg:mt-0 lg:text-base lg:text-gold-ink">{formatBRL(pix)} no Pix</span>
          </p>
        </div>
        <div className="absolute bottom-3 right-3 flex items-center gap-2 text-plum mid:left-0 mid:justify-end lg:hidden pointer-events-none [&_button]:pointer-events-auto [&_button]:border-0 [&_button]:bg-background/90"><TableButton slug={product.slug} name={product.nome} /><FavoriteButton produtoId={product.id} /></div>
      </div>

      <div className="shrink-0 space-y-2.5 px-4 pb-4 pt-3 low:space-y-2 low:pb-3 low:pt-2.5 lg:space-y-5 lg:p-0 lg:pt-5">
        {inClub && Number.isFinite(current) && <PurchaseMode mode={mode} onChange={setMode} price={current} />}

        {grinds.length > 0 && grind && <GrindPicker grinds={grinds} grind={grind} onChange={setGrind} />}

        {weights.length > 1 && (
          <fieldset>
            <legend className="font-body text-base font-semibold text-brown-dark">Tamanho</legend>
            <div className="mt-1.5 flex flex-wrap gap-2 lg:mt-2.5">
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
            <div className={cn("flex items-center gap-3", offers.length > 1 && "max-lg:hidden")}>
              <QuantityStepper quantity={quantity} stock={stock} onChange={setQuantity} />
              <Button size="lg" onClick={buyNow} className="hidden flex-1 whitespace-nowrap px-4 lg:inline-flex">Comprar agora</Button>
              <Button size="lg" variant="outline" onClick={add} className="flex-1 px-4 lg:flex-none lg:px-6"><ShoppingBag /> No carrinho</Button>
              <span className="hidden lg:block"><FavoriteButton produtoId={product.id} /></span>
            </div>
            {stock <= 5 && <p className="font-body text-sm text-brown">{stock === 1 ? "Resta 1 unidade" : `Restam ${stock} unidades`} no estoque.</p>}
          </>
        ) : (
          <div className="space-y-3">
            <p className="font-body text-base text-brown">Este café acabou. Deixe seu e-mail e a gente avisa quando chegar.</p>
            <BackInStockNotify produtoId={product.id} produtoNome={product.nome} />
          </div>
        )}

        {isCoffee(product) && !inClub && (
          <Link to="/assinatura" className="flex min-h-11 items-center gap-3 rounded-2xl bg-cherry px-3 py-1.5 max-lg:[@media(max-height:690px)]:hidden font-body leading-tight text-cream-100">
            <span className="block h-10 w-12 shrink-0"><PackPhoto art={CLUB_ART} sizes="3rem" /></span>
            <span className="min-w-0 flex-1 text-[15px]"><strong className="font-semibold text-label">Quer receber todo mês?</strong> Clube desde {formatBRL(CLUB_FROM_PRICE)}, com frete</span>
          </Link>
        )}
      </div>

      <ActionBar
        value={monthly ? `${formatBRL(monthlyFrom.price)} por mês` : formatBRL(current * quantity)}
        detail={monthly ? "1 pacote, frete incluído" : available ? `${formatBRL(cartPixTotal(current * quantity, 0))} no Pix` : "Sem estoque agora"}
      >
        {monthly ? <Button asChild><Link to={clubLink(monthlyFrom.tipo, product.slug, grind)}>Assinar</Link></Button>
          : available ? (
            <>
              <button type="button" onClick={add} aria-label="Pôr no carrinho" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-label/60 text-label transition-colors active:bg-white/10"><ShoppingBag className="h-5 w-5" aria-hidden="true" /></button>
              <Button onClick={buyNow} className="px-5">Comprar</Button>
            </>
          )
          : <Button asChild variant="outline"><Link to="/cafes">Ver outros</Link></Button>}
      </ActionBar>
    </div>
  );
};

export default ProductBuyBox;
