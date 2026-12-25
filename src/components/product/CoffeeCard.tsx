import { Link } from "react-router-dom";
import OptimizedImage from "@/components/ui/optimized-image";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import type { Produto } from "@/hooks/useProdutos";
import { isAvailable } from "@/lib/catalog";
import { formatBRL, safePixPrice } from "@/lib/money";

interface CoffeeCardProps {
  product: Produto;
  eager?: boolean;
}

/** One product, one decision: the whole card opens the page where the grind and the quantity are chosen. */
const CoffeeCard = ({ product, eager = false }: CoffeeCardProps) => {
  const { data: ratings } = useProdutoRatings();
  const rating = ratings?.[product.id];
  const available = isAvailable(product);
  const price = product.preco_promocional ?? product.preco;
  const photo = product.imagens?.[0];

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-cream-400 bg-card transition-shadow duration-300 hover:shadow-[0_24px_48px_-24px_hsl(var(--brown-deep,30_35%_10%)/0.35)]">
      <div className="relative aspect-[4/5] overflow-hidden bg-cream-200">
        {photo ? (
          <OptimizedImage
            src={photo.url}
            alt={photo.alt_text || product.nome}
            eager={eager}
            sizes="(max-width: 640px) 100vw, 50vw"
            className="transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <PhotoPlaceholder label={product.nome} />
        )}
        {!available && (
          <span className="absolute left-4 top-4 rounded-full bg-brown-deep px-3 py-1.5 font-body text-xs font-medium text-cream-100">Esgotado</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 lg:p-6">
        <h3 className="font-display text-xl font-semibold leading-tight text-brown-dark lg:text-2xl">
          <Link to={`/cafe/${product.slug}`} className="after:absolute after:inset-0 after:content-['']">{product.nome}</Link>
        </h3>
        {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
          <p className="mt-1.5 font-body text-sm text-muted-foreground">Notas de {listNotes(product.notas_sensoriais)}</p>
        )}
        {rating && rating.total > 0 && (
          <p className="mt-1.5 font-body text-sm text-muted-foreground">
            {rating.media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5, {rating.total} {rating.total === 1 ? "avaliação" : "avaliações"}
          </p>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="font-body leading-tight">
            {product.preco_promocional != null && <span className="block text-sm text-muted-foreground line-through">{formatBRL(product.preco)}</span>}
            <span className="block text-2xl font-semibold tabular-nums text-brown-dark">{formatBRL(price)}</span>
            <span className="mt-0.5 block text-sm text-gold-ink">{formatBRL(safePixPrice(product.preco, product.preco_promocional))} no Pix</span>
          </p>
          <span aria-hidden="true" className={`inline-flex min-h-11 items-center rounded-full px-5 font-body text-sm font-semibold transition-colors ${available ? "bg-gold text-brown-deep group-hover:bg-gold-light" : "border border-cream-500 text-brown"}`}>
            {available ? "Comprar" : "Avise-me"}
          </span>
        </div>
      </div>
    </article>
  );
};

/** ["Mel", "Baunilha", "Caramelo"] → "mel, baunilha e caramelo" */
export function listNotes(notes: readonly string[]): string {
  const words = notes.map((note) => note.toLocaleLowerCase("pt-BR"));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} e ${words[words.length - 1]}`;
}

export default CoffeeCard;
