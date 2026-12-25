import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import AlbumFrame from "@/components/album/AlbumFrame";
import ProductBuyBox from "@/components/product/ProductBuyBox";
import ProductFacts from "@/components/product/ProductFacts";
import ProductGallery from "@/components/product/ProductGallery";
import ProductReviews from "@/components/product/ProductReviews";
import ShareButtons from "@/components/product/ShareButtons";
import Layout from "@/components/layout/Layout";
import RowLink from "@/components/RowLink";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import { useProdutoBySlug, useProdutos } from "@/hooks/useProdutos";
import { trackViewItem } from "@/lib/analytics";
import { isAvailable, sortForStorefront } from "@/lib/catalog";
import { formatBRL } from "@/lib/money";
import { listNotes } from "@/lib/notes";
import { productJsonLd } from "@/lib/productJsonLd";
import { seoPage } from "@/lib/seoPages";
import { STORE, absoluteUrl } from "@/lib/storeInfo";

const MAX_RELATED = 3;

const ProductSkeleton = () => (
  <Layout actionBar>
    <AlbumFrame photo={<div className="h-full w-full animate-pulse bg-cream-400 motion-reduce:animate-none" />}>
      <div className="animate-pulse space-y-4 motion-reduce:animate-none" aria-busy="true" aria-label="Carregando o produto">
        <div className="h-12 w-4/5 rounded-lg bg-cream-300" />
        <div className="h-6 w-1/2 rounded bg-cream-300" />
        <div className="h-10 w-40 rounded bg-cream-300" />
        <div className="h-24 rounded-xl bg-cream-300" />
      </div>
    </AlbumFrame>
  </Layout>
);

const ProdutoPage = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data: product, isLoading, error } = useProdutoBySlug(slug);
  const { data: allProducts = [] } = useProdutos();
  const { data: ratings } = useProdutoRatings();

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

      <AlbumFrame photo={<ProductGallery images={product.imagens || []} productName={product.nome} />}>
        <ProductBuyBox key={product.id} product={product} />
        <div className="mt-12 lg:mt-20"><ProductFacts product={product} /></div>
        <section className="mt-12 lg:mt-16"><ProductReviews produtoId={product.id} /></section>
        {related.length > 0 && (
          <section className="mt-12 lg:mt-16">
            <h2 className="mb-2 font-display text-3xl text-brown-dark lg:text-4xl">Leve também</h2>
            <ul className="divide-y divide-cream-500 border-y border-cream-500">
              {related.map((item) => (
                <li key={item.id}><RowLink to={`/cafe/${item.slug}`} photo={item.imagens?.[0]?.url} title={item.nome} text={formatBRL(item.preco_promocional ?? item.preco)} /></li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-8"><ShareButtons url={`/cafe/${product.slug}`} title={product.nome} /></div>
      </AlbumFrame>

    </Layout>
  );
};

export default ProdutoPage;
