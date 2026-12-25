import { Link } from "react-router-dom";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import Price from "@/components/Price";
import OptimizedImage from "@/components/ui/optimized-image";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import type { Produto } from "@/hooks/useProdutos";
import { isAvailable } from "@/lib/catalog";
import { formatBRL, safePixPrice } from "@/lib/money";
import { listNotes } from "@/lib/notes";

interface CoffeeCardProps {
  product: Produto;
  eager?: boolean;
}

/** One product: the photo, its name and the price. The whole piece opens the purchase; a coffee that ran out opens its page. */
const CoffeeCard = ({ product, eager = false }: CoffeeCardProps) => {
  const { data: ratings } = useProdutoRatings();
  const rating = ratings?.[product.id];
  const available = isAvailable(product);
  const photo = product.imagens?.[0];

  return (
    <article className="group relative min-w-0 rounded-xl has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[hsl(var(--focus))]">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-photo">
        {photo ? (
          <OptimizedImage
            src={photo.url}
            alt={photo.alt_text || product.nome}
            eager={eager}
            sizes="(min-width: 1024px) 40vw, 50vw"
            className="object-[50%_85%] transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <PhotoPlaceholder label={product.nome} />
        )}
        {!available && <span className="absolute left-3 top-3 rounded-full bg-brown-deep px-3 py-1.5 font-body text-sm font-medium text-cream-100">Esgotado</span>}
      </div>
      <div className="mt-3 lg:mt-5 lg:flex lg:items-start lg:justify-between lg:gap-6">
        <div className="min-w-0">
          <h3 className="font-display text-xl leading-[1.05] text-brown-dark lg:text-4xl">
            {available
              ? <QuickBuyLink slug={product.slug} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{product.nome}</QuickBuyLink>
              : <Link to={`/cafe/${product.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{product.nome}</Link>}
          </h3>
          {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
            <p className="mt-1.5 hidden font-body text-base text-brown sm:block lg:mt-2 lg:text-lg">Notas de {listNotes(product.notas_sensoriais)}</p>
          )}
          {rating && rating.total > 0 && (
            <p className="mt-1 font-body text-sm text-muted-foreground">
              {rating.media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5, {rating.total} {rating.total === 1 ? "avaliação" : "avaliações"}
            </p>
          )}
        </div>
        <p className="mt-1.5 shrink-0 font-body leading-snug lg:mt-0 lg:text-right">
          {product.preco_promocional != null && <span className="block text-sm text-muted-foreground line-through">{formatBRL(product.preco)}</span>}
          <Price value={product.preco_promocional ?? product.preco} className="block text-[1.6rem] leading-tight text-brown-dark lg:text-5xl" />
          <span className="block text-sm text-gold-ink lg:text-base">{formatBRL(safePixPrice(product.preco, product.preco_promocional))} no Pix</span>
        </p>
      </div>
    </article>
  );
};

export default CoffeeCard;
