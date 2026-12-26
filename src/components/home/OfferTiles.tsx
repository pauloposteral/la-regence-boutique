import { Link } from "react-router-dom";
import LivePack from "@/components/motion/LivePack";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import { useProdutos } from "@/hooks/useProdutos";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_ART, packArt, type PackArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

/** Coffees beside the club; the others are in the shop. */
const MAX_COFFEES = 3;

interface TileProps {
  to: string;
  /** A coffee opens the quick purchase; the club has its own page. */
  slug?: string;
  art?: PackArt;
  photo?: string;
  name: string;
  detail: string;
  price: string;
  /** Place in the row. */
  order: number;
}

/** The pack is the button: whole, a little taller than its own tile, on the color where it stands out. All of it opens the purchase. */
const Tile = ({ slug, art, to, photo, name, detail, price, order }: TileProps) => {
  const known = art ?? (slug ? packArt(slug) : null);
  const tone = TONES[known?.ground ?? "plum"];
  const look = cn("group relative flex h-full min-w-0 flex-col justify-end rounded-2xl px-2 pb-2.5 font-body transition-transform duration-200 active:scale-[0.97] motion-reduce:transition-none lg:px-4 lg:pb-4", tone.ground, tone.text);
  const face = (
    <>
      <span className="-mt-5 mb-1.5 block h-0 min-h-0 flex-1 px-1 lg:-mt-8 lg:mb-3"><LivePack slug={slug} art={art} photo={photo} order={order} rise eager sizes="(min-width: 1024px) 12rem, 30vw" /></span>
      <strong translate="no" className="type-tile whitespace-nowrap">{name}</strong>
      <span className="mt-1 text-[0.875rem] leading-tight lg:text-lg">{detail}</span>
      <span className="text-[0.9375rem] font-semibold tabular-nums leading-tight lg:text-xl">{price}</span>
    </>
  );
  return slug ? <QuickBuyLink slug={slug} className={look}>{face}</QuickBuyLink> : <Link to={to} className={look}>{face}</Link>;
};

/** Every way of buying at once: the coffees of the house and the club, on their own photos. */
const OfferTiles = ({ className }: { className?: string }) => {
  const { data: products = [], isLoading } = useProdutos();
  const coffees = sortForStorefront(products.filter((product) => isCoffee(product) && isAvailable(product))).slice(0, MAX_COFFEES);
  return (
    // WHY the key: when the coffees arrive, the browser would keep the row stopped at the club, the only tile that was already there.
    <ul key={isLoading ? "loading" : "ready"} aria-label="Cafés e clube" aria-busy={isLoading} className={cn("grid snap-x scroll-px-5 grid-rows-[minmax(0,1fr)] auto-cols-[minmax(6.25rem,1fr)] grid-flow-col gap-2 overflow-x-auto pt-5 [scrollbar-width:none] lg:auto-cols-[clamp(11rem,14.4vw,13rem)] lg:gap-3.5 lg:pt-8 [&::-webkit-scrollbar]:hidden", className)}>
      {isLoading
        ? [0, 1].map((i) => <li key={i} aria-hidden="true" className="rounded-2xl bg-white/10" />)
        : coffees.map((coffee, order) => {
          const size = coffee.nome.slice(coffeeName(coffee.nome).length).trim();
          return (
            <li key={coffee.id} data-ledge className="min-h-0 snap-start">
              <Tile order={order} slug={coffee.slug} to={`/cafe/${coffee.slug}`} photo={coffee.imagens?.[0]?.url} name={coffeeName(coffee.nome)} detail={size} price={formatBRL(coffee.preco_promocional ?? coffee.preco)} />
            </li>
          );
        })}
      <li data-ledge className="min-h-0 snap-start"><Tile order={coffees.length} to="/assinatura" art={CLUB_ART} name="Clube" detail="todo mês" price={`desde ${formatBRL(CLUB_FROM_PRICE).replace(",00", "")}`} /></li>
    </ul>
  );
};

export default OfferTiles;
