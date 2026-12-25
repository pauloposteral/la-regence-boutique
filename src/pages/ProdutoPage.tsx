import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import CoffeeCard, { listNotes } from "@/components/product/CoffeeCard";
import ProductBuyBox from "@/components/product/ProductBuyBox";
import ProductFacts from "@/components/product/ProductFacts";
import ProductGallery from "@/components/product/ProductGallery";
import ProductReviews from "@/components/product/ProductReviews";
import ShareButtons from "@/components/product/ShareButtons";
import Layout from "@/components/layout/Layout";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import StoreBreadcrumb from "@/components/StoreBreadcrumb";
import { useProdutoRatings } from "@/hooks/useProdutoRatings";
import { useProdutoBySlug, useProdutos } from "@/hooks/useProdutos";
import { trackViewItem } from "@/lib/analytics";
import { isAvailable, sortForStorefront } from "@/lib/catalog";
import { productJsonLd } from "@/lib/productJsonLd";
import { STORE, absoluteUrl } from "@/lib/storeInfo";

const MAX_RELATED = 3;

const ProductSkeleton = () => (
  <Layout>
    <div className="container mx-auto grid animate-pulse gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:px-8" aria-busy="true" aria-label="Carregando o produto">
      <div className="aspect-[4/5] rounded-2xl bg-cream-300" />
      <div className="space-y-5">
        <div className="h-10 w-3/4 rounded bg-cream-300" />
        <div className="h-5 w-1/2 rounded bg-cream-300" />
        <div className="h-12 w-40 rounded bg-cream-300" />
        <div className="h-32 rounded-xl bg-cream-300" />
        <div className="h-14 rounded-full bg-cream-300" />
      </div>
    </div>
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
  const notes = product.notas_sensoriais?.length ? ` com notas de ${listNotes(product.notas_sensoriais)}` : "";

  return (
    <Layout>
      <SEOHead
        title={product.nome}
        description={`${product.nome}${notes}. Da ${STORE.name}, em grãos ou moído para o seu método, com entrega em todo o Brasil.`}
        image={product.imagens?.[0]?.url}
        type="product"
        jsonLd={productJsonLd(product, ratings?.[product.id])}
      />
      <SEOBreadcrumb items={[
        { name: "Início", url: absoluteUrl("/") },
        { name: "Cafés", url: absoluteUrl("/cafes") },
        { name: product.nome, url: absoluteUrl(`/cafe/${product.slug}`) },
      ]} />

      <div className="container mx-auto px-5 pb-20 lg:px-8">
        <StoreBreadcrumb trail={[{ label: "Cafés", to: "/cafes" }]} current={product.nome} />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.imagens || []} productName={product.nome} />
          <ProductBuyBox key={product.id} product={product} />
        </div>

        <div className="mt-16 lg:mt-24"><ProductFacts product={product} /></div>
        <section className="mt-16 lg:mt-24"><ProductReviews produtoId={product.id} /></section>
        <div className="mt-10"><ShareButtons url={`/cafe/${product.slug}`} title={product.nome} /></div>

        {related.length > 0 && (
          <section className="mt-16 border-t border-cream-400 pt-12 lg:mt-24">
            <h2 className="mb-8 font-display text-2xl font-semibold text-brown-dark lg:text-4xl">Leve também</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {related.map((item) => <CoffeeCard key={item.id} product={item} />)}
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
};

export default ProdutoPage;
