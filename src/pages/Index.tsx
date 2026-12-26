import SEOHead from "@/components/SEOHead";
import HomePanels from "@/components/home/HomePanels";
import Layout from "@/components/layout/Layout";
import { seoFor } from "@/lib/seoPages";

/** One screen on the phone: the film with everything on sale, and beside it everything to know. */
const Index = () => (
  <Layout oneScreen>
    <SEOHead {...seoFor("/")} />
    <HomePanels />
  </Layout>
);

export default Index;
