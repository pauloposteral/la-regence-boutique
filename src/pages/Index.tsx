import { lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import CoffeeShelf from "@/components/home/CoffeeShelf";
import CuriosityStrip from "@/components/home/CuriosityStrip";
import HeroFilm from "@/components/home/HeroFilm";
import LazySection from "@/components/home/LazySection";
import PromiseStrip from "@/components/home/PromiseStrip";
import Layout from "@/components/layout/Layout";
import { storeJsonLd } from "@/lib/structuredData";

const StorySection = lazy(() => import("@/components/home/StorySection"));
const BrewPicker = lazy(() => import("@/components/home/BrewPicker"));
const ClubBand = lazy(() => import("@/components/home/ClubBand"));
const TiaoInvite = lazy(() => import("@/components/home/TiaoInvite"));
const DynamicBanners = lazy(() => import("@/components/home/DynamicBanners"));

const Index = () => (
  <Layout>
    <SEOHead
      title="Café especial em grãos e moído, com clube de assinatura"
      description="Compre os cafés especiais da La Regence, torrados em Andradina, SP, ou assine o clube e receba todo mês com frete grátis. Entrega em todo o Brasil."
      jsonLd={storeJsonLd()}
    />
    <HeroFilm />
    <CuriosityStrip />
    <CoffeeShelf />
    <LazySection rootMargin="600px"><Suspense fallback={<div className="min-h-[40rem]" />}><ClubBand /></Suspense></LazySection>
    <LazySection rootMargin="600px"><Suspense fallback={<div className="min-h-[40rem]" />}><StorySection /></Suspense></LazySection>
    <LazySection rootMargin="600px"><Suspense fallback={<div className="min-h-[30rem]" />}><BrewPicker /></Suspense></LazySection>
    <Suspense fallback={null}><DynamicBanners /></Suspense>
    <LazySection rootMargin="600px"><Suspense fallback={<div className="min-h-[14rem]" />}><TiaoInvite /></Suspense></LazySection>
    <PromiseStrip />
  </Layout>
);

export default Index;
