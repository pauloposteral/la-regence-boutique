import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import OptimizedImage from "@/components/ui/optimized-image";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import type { Mode } from "@/components/product/PurchaseMode";
import type { Produto } from "@/hooks/useProdutos";
import { coffeeName, isAvailable } from "@/lib/catalog";
import { CLUB_FROM_PRICE, CLUB_PLANS, PACK_GRAMS, clubLink } from "@/lib/clubPlans";
import { formatBRL, safePixPrice } from "@/lib/money";

/** A coffee on the shelf. With a mouse, the second photo shows the cup; the button follows the way of buying. */
const ShelfCard = ({ product, mode }: { product: Produto; mode: Mode }) => {
  const [pack, cup] = product.imagens ?? [];
  const monthly = mode === "todo_mes";
  const available = isAvailable(product);
  const page = `/cafe/${product.slug}`;
  const name = monthly ? coffeeName(product.nome) : product.nome;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-cream-400 bg-background">
      <Link to={page} tabIndex={-1} aria-hidden="true" className="relative block aspect-[4/5] overflow-hidden bg-photo lg:aspect-square">
        {pack ? <OptimizedImage src={pack.url} alt="" sizes="(min-width: 1024px) 45vw, 78vw" className="object-[50%_85%] transition-transform duration-700 motion-safe:group-hover:scale-[1.04]" /> : <PhotoPlaceholder label={product.nome} />}
        {cup && (
          <span className="absolute inset-0 hidden opacity-0 transition-opacity duration-500 group-hover:opacity-100 lg:block">
            <OptimizedImage src={cup.url} alt="" sizes="45vw" className="object-center" />
          </span>
        )}
        {!available && <span className="absolute left-3 top-3 rounded-full bg-brown-deep px-3 py-1.5 font-body text-sm font-medium text-cream-100">Esgotado</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4 lg:p-7">
        <h3 className="font-display text-[1.7rem] leading-none text-brown-dark lg:text-4xl"><Link to={page}>{name}</Link></h3>
        {product.notas_sensoriais && product.notas_sensoriais.length > 0 ? (
          <ul aria-label="Notas do café" className="mt-3 flex flex-wrap gap-1.5">
            {product.notas_sensoriais.slice(0, 3).map((note) => <li key={note} className="rounded-full border border-gold/60 px-2.5 py-0.5 font-body text-sm text-brown lg:text-base">{note}</li>)}
          </ul>
        ) : product.descricao && <p className="mt-3 line-clamp-2 font-body text-[15px] leading-snug text-brown lg:text-base">{product.descricao}</p>}
        <p className="mt-auto pt-4 font-body leading-snug">
          <span className="font-display text-3xl tabular-nums text-brown-dark lg:text-5xl">{formatBRL(monthly ? CLUB_FROM_PRICE : product.preco_promocional ?? product.preco)}</span>
          <span className="mt-1 block text-[15px] text-gold-ink lg:text-lg">
            {monthly ? `por mês, ${PACK_GRAMS} g com frete incluído` : `${formatBRL(safePixPrice(product.preco, product.preco_promocional))} no Pix, 10% a menos`}
          </span>
        </p>
        <Button asChild size="lg" variant={available ? "default" : "outline"} className="mt-4 w-full">
          <Link to={monthly && available ? clubLink(CLUB_PLANS[0].tipo, product.slug, null) : page} aria-label={`${monthly ? "Assinar" : available ? "Comprar" : "Avise-me do"} ${name}`}>
            {!available ? "Avise-me quando chegar" : monthly ? "Assinar este café" : "Escolher a moagem"}
          </Link>
        </Button>
      </div>
    </article>
  );
};

export default ShelfCard;
