import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Deck, { type DeckPanel } from "@/components/layout/Deck";
import PackPhoto from "@/components/product/PackPhoto";
import ProductBuyBox from "@/components/product/ProductBuyBox";
import { AboutPanel, BrewPanel, DeliveryPanel, SheetPanel } from "@/components/product/ProductPanels";
import ProductGallery from "@/components/product/ProductGallery";
import ProductReviews from "@/components/product/ProductReviews";
import ShareButtons from "@/components/product/ShareButtons";
import ShippingCalculator from "@/components/product/ShippingCalculator";
import Layout from "@/components/layout/Layout";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/hooks/useAuth";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import { useProdutoBySlug, useProdutos } from "@/hooks/useProdutos";
import { trackViewItem } from "@/lib/analytics";
import { coffeeName, isAvailable, isCoffee, sortForStorefront } from "@/lib/catalog";
import { formatBRL } from "@/lib/money";
import { listNotes } from "@/lib/notes";
import { packArt } from "@/lib/packArt";
import { productJsonLd } from "@/lib/productJsonLd";
import { seoPage } from "@/lib/seoPages";
import { STORE, absoluteUrl } from "@/lib/storeInfo";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

const MAX_RELATED = 2;

const ProductSkeleton = () => (
  <Layout actionBar>
    <div className="flex min-h-0 flex-1 animate-pulse flex-col motion-reduce:animate-none lg:grid lg:h-[calc(100dvh-var(--header))] lg:grid-cols-2" aria-busy="true" aria-label="Carregando o produto">
      <div className="min-h-[9rem] flex-1 bg-cream-400" />
      <div className="space-y-3 p-4 lg:p-[4.5vw]">{[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-cream-300" />)}</div>
    </div>
  </Layout>
);

const ProdutoPage = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data: product, isLoading, error } = useProdutoBySlug(slug);
  const { data: allProducts = [] } = useProdutos();
  const { data: ratings } = useProdutoRatings();
  const { user } = useAuth();
  const [gallery, setGallery] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!product) return;
    trackViewItem({ id: product.id, name: product.nome, price: Number(product.preco_promocional ?? product.preco), category: product.categoria?.nome });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: one view per product, not per refetch.
  }, [product?.id]);

  if (isLoading) return <ProductSkeleton />;
  if (error || !product) return <Navigate to="/404" replace />;

  const related = sortForStorefront(allProducts.filter((item) => item.id !== product.id && isAvailable(item))).slice(0, MAX_RELATED);
  const seo = seoPage(`/cafe/${product.slug}`);
  const notes = product.notas_sensoriais?.length ? ` com notas de ${listNotes(product.notas_sensoriais)}` : "";

  const price = Number(product.preco_promocional ?? product.preco);
  const coffee = isCoffee(product);
  const rated = (ratings?.[product.id]?.total ?? 0) > 0;
  const also = related.length > 0 && (
    <section className="shrink-0">
      <h2 className="type-tab text-plum low:sr-only lg:!text-2xl">Leve também</h2>
      <ul className="mt-2 grid grid-cols-2 gap-2 low:mt-0">
        {related.map((item) => {
          const tone = TONES[packArt(item.slug)?.ground ?? "plum"];
          return (
            <li key={item.id}>
              <Link to={`/cafe/${item.slug}`} className={cn("flex min-h-[4.25rem] low:min-h-[3.5rem] low:py-1 items-center gap-2.5 rounded-2xl px-2.5 py-1.5 font-body leading-tight", tone.ground, tone.text)}>
                <span className="block h-14 w-10 shrink-0 low:h-11 low:w-8"><PackPhoto slug={item.slug} photo={item.imagens?.[0]?.url} sizes="3rem" /></span>
                <span className="min-w-0"><strong className="type-tab block whitespace-nowrap max-[374px]:!text-[1.05rem]">{coffeeName(item.nome)}</strong><span className="mt-1 block text-[15px] font-semibold tabular-nums">{formatBRL(item.preco_promocional ?? item.preco)}</span></span>
              </Link>
            </li>
          );
        })}
        {related.length === 1 && <li className="flex items-center justify-center rounded-2xl border border-cream-600"><ShareButtons compact url={`/cafe/${product.slug}`} title={product.nome} /></li>}
      </ul>
    </section>
  );
  const panels: DeckPanel[] = [
    { id: "comprar", label: "Comprar", content: <ProductBuyBox key={product.id} product={product} gallery={gallery} /> },
    { id: "sobre", label: "Sobre", content: <AboutPanel product={product} /> },
    ...(coffee ? [{ id: "ficha", label: "Ficha", content: <SheetPanel product={product}>{also}</SheetPanel> }, { id: "preparo", label: "Preparo", content: <BrewPanel /> }] : []),
    { id: "entrega", label: "Entrega", content: <DeliveryPanel calculator={(rules) => (isAvailable(product) && Number.isFinite(price) ? <ShippingCalculator produtoId={product.id} quantidade={1} precoUnitario={price}>{rules}</ShippingCalculator> : rules)} /> },
    ...(rated || user ? [{ id: "opinioes", label: "Opiniões", content: <div className="px-4 pb-6 pt-4 lg:px-[4.5vw] lg:pt-8"><ProductReviews produtoId={product.id} /></div> }] : []),
  ];

  return (
    <Layout actionBar>
      <SEOHead
        title={seo?.title ?? product.nome}
        description={seo?.description ?? `${product.nome}${notes}. Da ${STORE.name}, em grãos ou moído para o seu método, com entrega em todo o Brasil.`}
        image={seo?.image ?? product.imagens?.[0]?.url}
        imageAlt={seo?.imageAlt}
        type="product"
        jsonLd={productJsonLd(product, ratings?.[product.id])}
      />
      <SEOBreadcrumb items={[
        { name: "Início", url: absoluteUrl("/") },
        { name: "Cafés", url: absoluteUrl("/cafes") },
        { name: product.nome, url: absoluteUrl(`/cafe/${product.slug}`) },
      ]} />

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:h-[calc(100dvh-var(--header))] lg:min-h-[43rem] lg:flex-none lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
        <div className="relative hidden min-h-0 overflow-hidden bg-photo lg:block"><ProductGallery slug={product.slug} images={product.imagens || []} productName={product.nome} stageRef={setGallery} /></div>
        <Deck key={product.id} label={product.nome} tone="plum" everywhere panels={panels} />
      </div>
    </Layout>
  );
};

export default ProdutoPage;
