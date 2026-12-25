import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import ColorBand from "@/components/ColorBand";
import BrewMethods from "@/components/home/BrewMethods";
import CoffeeCard from "@/components/product/CoffeeCard";
import LabelTable from "@/components/LabelTable";
import Layout from "@/components/layout/Layout";
import RowLink from "@/components/RowLink";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProdutos, type Produto } from "@/hooks/useProdutos";
import { SEARCH_FROM, isCoffee, sortForStorefront } from "@/lib/catalog";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_PHOTO } from "@/lib/productPhotos";
import { seoFor } from "@/lib/seoPages";
import { absoluteUrl } from "@/lib/storeInfo";
import { coffeesTable } from "@/lib/storeTables";
import { coffeeListJsonLd } from "@/lib/structuredData";

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function matches(product: Produto, term: string): boolean {
  return [product.nome, product.origem ?? "", product.categoria?.nome ?? "", ...(product.notas_sensoriais ?? [])].some((text) => plain(text).includes(term));
}

const Shelf = ({ title, products, eager = false }: { title: string; products: Produto[]; eager?: boolean }) => (
  <section aria-label={title}>
    <div className={`grid grid-cols-2 gap-x-4 gap-y-9 lg:gap-x-10 lg:gap-y-14 ${products.length > 2 ? "lg:grid-cols-3" : ""}`}>
      {products.map((product, i) => <CoffeeCard key={product.id} product={product} eager={eager && i < 2} />)}
    </div>
  </section>
);

const CafesPage = () => {
  const { data: products = [], isLoading, isError, refetch } = useProdutos();
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get("q") ?? "");

  const search = (value: string) => {
    setTerm(value);
    // WHY a copy: the catalogue owns only `q`; campaign parameters stay in the address.
    const next = new URLSearchParams(params);
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    setParams(next, { replace: true });
  };

  const { coffees, others } = useMemo(() => {
    const wanted = plain(term);
    const found = sortForStorefront(wanted ? products.filter((product) => matches(product, wanted)) : products);
    return { coffees: found.filter(isCoffee), others: found.filter((product) => !isCoffee(product)) };
  }, [products, term]);
  const empty = coffees.length + others.length === 0;
  // WHY two at most: a third column does not fit a phone. The rest of the coffees are compared on their own pages.
  const comparison = term ? null : coffeesTable(coffees.slice(0, 2));

  return (
    <Layout>
      <SEOHead {...seoFor("/cafes")} {...(products.length > 0 ? { jsonLd: coffeeListJsonLd(sortForStorefront(products).filter(isCoffee).map((coffee) => ({ slug: coffee.slug, name: coffee.nome }))) } : {})} />
      <SEOBreadcrumb items={[{ name: "Início", url: absoluteUrl("/") }, { name: "Cafés", url: absoluteUrl("/cafes") }]} />

      <ColorBand tone="marigold" title="Nossos cafés" photo="/images/loja/ramo-de-cafe-800.webp" photoClass="object-[50%_28%]"><p>Torrados aqui na casa. Diga como você prepara e a gente mói na medida.</p></ColorBand>
      <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 lg:px-[4.5vw] lg:pb-20 lg:pt-14">
          {(products.length > SEARCH_FROM || term) && (
            <div className="relative mb-6 w-full sm:w-80 lg:mb-10" id="buscar">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" aria-label="Buscar na loja" placeholder="Buscar na loja" value={term} onChange={(e) => search(e.target.value)} className="h-12 rounded-full bg-card pl-12 text-base md:text-base" />
            </div>
          )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 lg:gap-10" aria-busy="true" aria-label="Carregando os cafés">
            {[0, 1].map((i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-cream-400 motion-reduce:animate-none" />)}
          </div>
        ) : isError ? (
          <div className="py-16 text-center">
            <p className="font-body text-lg text-brown">Não conseguimos carregar a loja agora.</p>
            <Button className="mt-5" onClick={() => void refetch()}>Tentar de novo</Button>
          </div>
        ) : empty ? (
          <div className="flex flex-col items-center py-16 text-center">
            <TiaoPose pose="atencao" size={128} />
            <p className="mt-4 font-body text-lg text-brown" role="status">{term ? `Nada encontrado para “${term}”.` : "A loja está sem produtos no momento."}</p>
            {term && <Button variant="outline" className="mt-5" onClick={() => search("")}>Ver a loja toda</Button>}
          </div>
        ) : (
          <div className="space-y-10 lg:space-y-16">
            {coffees.length > 0 && <Shelf title="Cafés" products={coffees} eager />}
            {comparison && <LabelTable {...comparison} />}
            <RowLink large tone="cherry" to="/assinatura" photo={CLUB_PHOTO.url} title="Receba todo mês" text={`Clube a partir de ${formatBRL(CLUB_FROM_PRICE)}, com frete incluído`} />
            {others.length > 0 && (
              <div>
                <h2 className="mb-6 type-section text-plum">Para acompanhar o café</h2>
                <Shelf title="Para acompanhar o café" products={others} />
              </div>
            )}
          </div>
        )}
      </div>
      <BrewMethods />
    </Layout>
  );
};

export default CafesPage;
