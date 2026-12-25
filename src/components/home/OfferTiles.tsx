import { Link } from "react-router-dom";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import { useProdutos } from "@/hooks/useProdutos";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_PHOTO, localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

/** Coffees beside the club; the others are in the shop. */
const MAX_COFFEES = 3;

interface TileProps {
  to: string;
  /** A coffee opens the quick purchase; the club has its own page. */
  slug?: string;
  photo?: string;
  name: string;
  detail: string;
  price: string;
  photoClass?: string;
}

/** The photo is the button: it carries the name and the price, and all of it opens the purchase. */
const Tile = ({ slug, to, photo, name, detail, price, photoClass }: TileProps) => {
  const look = "group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-2xl bg-brown-deep p-3 font-body text-white transition-transform duration-200 active:scale-[0.97] motion-reduce:transition-none lg:p-5";
  const face = (
    <>
    {photo && (
      <img src={photo} srcSet={localSrcSet(photo)} sizes="(min-width: 1024px) 16rem, 33vw" alt="" loading="eager" decoding="async"
        className={cn("absolute inset-x-0 top-0 -z-20 h-[88%] w-full object-cover transition-transform [mask-image:linear-gradient(to_bottom,black_62%,transparent)] duration-700 motion-safe:group-hover:scale-105", photoClass)} />
    )}
    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[55%] bg-gradient-to-t from-brown-deep via-brown-deep/60 to-transparent" />
    <strong className="type-name">{name}</strong>
    <span className="mt-0.5 text-[0.9375rem] leading-tight text-cream-300 lg:text-lg">{detail}</span>
    <span className="text-[0.9375rem] font-semibold tabular-nums leading-tight text-marigold lg:text-xl">{price}</span>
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
    <ul key={isLoading ? "loading" : "ready"} aria-label="Cafés e clube" aria-busy={isLoading} className={cn("grid snap-x scroll-px-5 auto-cols-[minmax(6.5rem,1fr)] grid-flow-col gap-2 overflow-x-auto [scrollbar-width:none] lg:auto-cols-[clamp(11rem,14.4vw,13rem)] lg:gap-3.5 [&::-webkit-scrollbar]:hidden", className)}>
      {isLoading
        ? [0, 1].map((i) => <li key={i} aria-hidden="true" className="rounded-2xl bg-white/10" />)
        : coffees.map((coffee) => {
          const size = coffee.nome.slice(coffeeName(coffee.nome).length).trim();
          const photo = coffee.imagens?.[1] ?? coffee.imagens?.[0];
          return (
            <li key={coffee.id} className="snap-start">
              <Tile slug={coffee.slug} to={`/cafe/${coffee.slug}`} photo={photo?.url} name={coffeeName(coffee.nome)} detail={size} price={formatBRL(coffee.preco_promocional ?? coffee.preco)} photoClass="object-[50%_100%] lg:object-[50%_78%]" />
            </li>
          );
        })}
      <li className="snap-start"><Tile to="/assinatura" photo={CLUB_PHOTO.url} name="Clube" detail="todo mês" price={`desde ${formatBRL(CLUB_FROM_PRICE).replace(",00", "")}`} photoClass="object-[50%_96%]" /></li>
    </ul>
  );
};

export default OfferTiles;
