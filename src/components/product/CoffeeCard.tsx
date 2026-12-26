import { Link } from "react-router-dom";
import PackPhoto from "@/components/product/PackPhoto";
import QuickBuyLink from "@/components/quickbuy/QuickBuyLink";
import Price from "@/components/Price";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import type { Produto } from "@/hooks/useProdutos";
import { isAvailable } from "@/lib/catalog";
import { formatBRL, safePixPrice } from "@/lib/money";
import { listNotes } from "@/lib/notes";
import { packArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface CoffeeCardProps {
  product: Produto;
  eager?: boolean;
}

const cover = "after:absolute after:inset-0 after:content-[''] focus-visible:outline-none";

/** One product standing whole on its color, with its name and the price. The whole piece opens the purchase; a coffee that ran out opens its page. */
const CoffeeCard = ({ product, eager = false }: CoffeeCardProps) => {
  const { data: ratings } = useProdutoRatings();
  const rating = ratings?.[product.id];
  const available = isAvailable(product);
  const photo = product.imagens?.[0];
  const art = packArt(product.slug);
  const tone = art ? TONES[art.ground] : { ground: "bg-label", title: "text-plum", text: "text-plum" };

  return (
    <article className={cn("group relative flex h-full min-w-0 flex-col rounded-3xl p-3 font-body has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[hsl(var(--focus))] lg:grid lg:min-h-[27rem] lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:p-7", tone.ground, tone.text)}>
      <div className="mb-2 h-0 min-h-[6.5rem] flex-1 low:mb-1 low:min-h-0 lg:mb-0 lg:h-[23.5rem]">
        {art || photo
          ? <PackPhoto slug={product.slug} photo={photo?.url} piece="scene" alt={photo?.alt_text || product.nome} eager={eager} sizes="(min-width: 1024px) 24vw, 45vw" className="transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
          : <PhotoPlaceholder label={product.nome} />}
      </div>
      <div className="min-w-0 lg:self-end">
        <h2 translate="no" className={cn("type-tile lg:!text-[2.6rem]", tone.title)}>
          {available
            ? <QuickBuyLink slug={product.slug} className={cover}>{product.nome}</QuickBuyLink>
            : <Link to={`/cafe/${product.slug}`} className={cover}>{product.nome}</Link>}
        </h2>
        {product.notas_sensoriais && product.notas_sensoriais.length > 0 && (
          <p className="mt-3 hidden text-xl leading-snug lg:block">Notas de {listNotes(product.notas_sensoriais)}</p>
        )}
        {rating && rating.total > 0 && (
          <p className="mt-1 text-sm">
            {rating.media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5, {rating.total} {rating.total === 1 ? "avaliação" : "avaliações"}
          </p>
        )}
        <p className="mt-1.5 leading-snug lg:mt-6">
          {product.preco_promocional != null && <span className="block text-sm line-through">{formatBRL(product.preco)}</span>}
          <Price value={product.preco_promocional ?? product.preco} className={cn("block text-[1.6rem] leading-tight lg:text-6xl", tone.title)} />
          <span className="block text-[15px] lg:mt-1 lg:text-xl">{available ? `${formatBRL(safePixPrice(product.preco, product.preco_promocional))} no Pix` : "Esgotado"}</span>
        </p>
      </div>
    </article>
  );
};

export default CoffeeCard;
