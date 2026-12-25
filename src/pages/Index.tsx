import { lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import CuriosityStrip from "@/components/home/CuriosityStrip";
import HeroFilm from "@/components/home/HeroFilm";
import PromiseStrip from "@/components/home/PromiseStrip";
import Layout from "@/components/layout/Layout";
import { seoFor } from "@/lib/seoPages";

const HomePanels = lazy(() => import("@/components/home/HomePanels"));
const DynamicBanners = lazy(() => import("@/components/home/DynamicBanners"));

/** Two screens: the film with everything on sale, and the panels with everything to know. */
const Index = () => (
  <Layout>
    <SEOHead {...seoFor("/")} />
    <HeroFilm />
    <CuriosityStrip />
    <Suspense fallback={<div className="min-h-[36rem] lg:min-h-[60rem]" />}><HomePanels /></Suspense>
    <Suspense fallback={null}><DynamicBanners /></Suspense>
    <PromiseStrip />
  </Layout>
);

export default Index;
