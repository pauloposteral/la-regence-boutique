import { lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import CoffeeShowcase from "@/components/home/CoffeeShowcase";
import HeroSection from "@/components/home/HeroSection";
import LazySection from "@/components/home/LazySection";
import PromiseStrip from "@/components/home/PromiseStrip";
import Layout from "@/components/layout/Layout";
import { storeJsonLd } from "@/lib/structuredData";

const ClubSection = lazy(() => import("@/components/home/ClubSection"));
const BrewMethods = lazy(() => import("@/components/home/BrewMethods"));
const StorySection = lazy(() => import("@/components/home/StorySection"));
const TestimonialsSection = lazy(() => import("@/components/home/TestimonialsSection"));
const DynamicBanners = lazy(() => import("@/components/home/DynamicBanners"));

const Index = () => (
  <Layout>
    <SEOHead
      title="Café especial em grãos e moído, com clube de assinatura"
      description="Compre os cafés especiais da La Regence, torrados em Andradina, SP, ou assine o clube e receba todo mês com frete grátis. Entrega em todo o Brasil."
      jsonLd={storeJsonLd()}
    />
    <HeroSection />
    <PromiseStrip />
    <CoffeeShowcase />
    {[ClubSection, BrewMethods, StorySection, TestimonialsSection, DynamicBanners].map((Section, i) => (
      <LazySection key={i} rootMargin="600px">
        <Suspense fallback={<div className="min-h-[20rem]" />}>
          <Section />
        </Suspense>
      </LazySection>
    ))}
  </Layout>
);

export default Index;
