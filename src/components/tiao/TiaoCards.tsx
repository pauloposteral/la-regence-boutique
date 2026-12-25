import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle, ShoppingBag } from "lucide-react";
import OptimizedImage from "@/components/ui/optimized-image";
import { useCart } from "@/contexts/CartContext";
import { useProdutoBySlug } from "@/hooks/useProdutos";
import type { TiaoCard } from "@/hooks/useTiaoChat";
import { CLUB_PLANS } from "@/lib/clubPlans";
import { GRIND_LABELS, grindFromParam } from "@/lib/grind";
import { formatBRL, safePixPrice, variantPromo } from "@/lib/money";
import { whatsappUrl } from "@/lib/storeInfo";

const boxClass = "rounded-2xl border border-cream-400 bg-card p-3 font-body";
const buttonClass = "flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-[15px] font-semibold text-brown-deep transition-colors hover:bg-gold-light";
const linkClass = "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-cream-500 bg-card px-4 py-3 font-body text-[15px] font-medium text-brown-dark";

interface CardProps { onDone: () => void }

/** The coffee with the price of the catalogue, never the one of the conversation. */
const CoffeeOffer = ({ slug, grind, onDone }: CardProps & { slug: string; grind: string | null }) => {
  const { addItem, openCart } = useCart();
  const { data: product } = useProdutoBySlug(slug);
  if (!product) return null;
  const chosen = grindFromParam(grind);
  const variant = chosen ? product.variantes.find((item) => item.moagem === chosen && item.estoque > 0) : undefined;
  const price = variant?.preco ?? product.preco;
  let promo: number | undefined;
  try { promo = variantPromo(product.preco, product.preco_promocional, price); } catch { promo = undefined; }
  const current = promo ?? price;
  const photo = product.imagens?.[0];

  const add = () => {
    if (!variant) return;
    addItem({
      produtoId: product.id, varianteId: variant.id, nome: product.nome, moagem: variant.moagem, peso: variant.peso, preco: price, precoPromocional: promo,
      quantidade: 1, imagemUrl: photo?.url, slug: product.slug,
    });
    onDone();
    openCart();
  };

  return (
    <div className={boxClass}>
      <div className="flex items-center gap-3">
        {photo && <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-cream-200"><OptimizedImage src={photo.url} alt={photo.alt_text || product.nome} sizes="64px" /></div>}
        <div className="min-w-0 leading-snug">
          <p className="font-display text-lg font-semibold text-brown-dark">{product.nome}</p>
          <p className="text-[15px] text-brown"><strong className="text-brown-dark">{formatBRL(current)}</strong>, {formatBRL(safePixPrice(current))} no Pix</p>
          {chosen && variant && <p className="text-sm text-muted-foreground">{GRIND_LABELS[chosen]}</p>}
        </div>
      </div>
      <div className="mt-3">
        {variant
          ? <button type="button" onClick={add} className={buttonClass}><ShoppingBag className="h-4 w-4" aria-hidden="true" /> Colocar no carrinho</button>
          : <Link to={`/cafe/${product.slug}`} onClick={onDone} className={buttonClass}>Escolher a moagem <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
      </div>
    </div>
  );
};

/** What the Tião shows under an answer. The customer decides; he never buys alone. */
const TiaoCards = ({ cards, onDone }: CardProps & { cards: TiaoCard[] }) => (
    <div className="mt-2 space-y-2">
      {cards.map((card, i) => {
        switch (card.tipo) {
          case "cafe":
            return <CoffeeOffer key={i} slug={card.slug} grind={card.moagem} onDone={onDone} />;
          case "plano": {
            const plan = CLUB_PLANS.find((item) => item.tipo === card.plano);
            return plan ? (
              <div key={i} className={boxClass}>
                <p className="font-display text-lg font-semibold text-brown-dark">Clube {plan.label}</p>
                <p className="text-[15px] leading-snug text-brown">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g por mês, <strong className="text-brown-dark">{formatBRL(plan.price)}</strong> com frete incluído</p>
                <Link to={`/assinatura?plano=${plan.tipo}#planos`} onClick={onDone} className={`${buttonClass} mt-3`}>Montar minha assinatura <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            ) : null;
          }
          case "frete":
            return (
              <ul key={i} className={`${boxClass} divide-y divide-cream-400 py-1`} aria-label={`Frete para o CEP ${card.cep}`}>
                {card.opcoes.map((option) => (
                  <li key={option.nome} className="flex items-center justify-between gap-3 py-2 text-[15px]">
                    <span className="leading-snug text-brown-dark">{option.nome}<span className="block text-sm text-muted-foreground">{option.prazo}</span></span>
                    <strong className="tabular-nums text-brown-dark">{option.preco === 0 ? "Grátis" : formatBRL(option.preco)}</strong>
                  </li>
                ))}
              </ul>
            );
          case "rastreio":
            return <Link key={i} to="/rastreio" onClick={onDone} className={linkClass}><span>Rastrear meu pedido</span><ArrowRight className="h-4 w-4 text-gold-ink" aria-hidden="true" /></Link>;
          case "equipe":
            return <a key={i} href={whatsappUrl("Oi! Estava conversando com o Tião na loja virtual e quero falar com a equipe.")} target="_blank" rel="noopener noreferrer" className={linkClass}><span>Falar com a equipe no WhatsApp</span><MessageCircle className="h-4 w-4 text-gold-ink" aria-hidden="true" /></a>;
          default:
            return null;
        }
      })}
    </div>
);

export default TiaoCards;
