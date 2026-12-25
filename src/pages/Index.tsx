import { lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import CoffeeAlbum from "@/components/home/CoffeeAlbum";
import LazySection from "@/components/home/LazySection";
import PromiseStrip from "@/components/home/PromiseStrip";
import Layout from "@/components/layout/Layout";
import { storeJsonLd } from "@/lib/structuredData";

const StorySection = lazy(() => import("@/components/home/StorySection"));
const DynamicBanners = lazy(() => import("@/components/home/DynamicBanners"));

const Index = () => (
  <Layout overPhoto>
    <SEOHead
      title="Café especial em grãos e moído, com clube de assinatura"
      description="Compre os cafés especiais da La Regence, torrados em Andradina, SP, ou assine o clube e receba todo mês com frete grátis. Entrega em todo o Brasil."
      jsonLd={storeJsonLd()}
    />
    <CoffeeAlbum />
    <PromiseStrip />
    <LazySection rootMargin="600px">
      <Suspense fallback={<div className="min-h-[40rem]" />}><StorySection /></Suspense>
    </LazySection>
    <Suspense fallback={null}><DynamicBanners /></Suspense>
  </Layout>
);

export default Index;
