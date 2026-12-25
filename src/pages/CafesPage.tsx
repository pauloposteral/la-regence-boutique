import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import BrewMethods from "@/components/home/BrewMethods";
import CoffeeCard from "@/components/product/CoffeeCard";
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
import { absoluteUrl } from "@/lib/storeInfo";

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

  return (
    <Layout>
      <SEOHead
        title="Cafés especiais em grãos e moídos"
        description="Compre café especial da torrefação La Regence, em Andradina, SP. Em grãos ou moído para coador, espresso, italiana e prensa. Entrega em todo o Brasil."
      />
      <SEOBreadcrumb items={[{ name: "Início", url: absoluteUrl("/") }, { name: "Cafés", url: absoluteUrl("/cafes") }]} />

      <div className="px-5 pb-12 pt-6 lg:px-[4.5vw] lg:pb-20 lg:pt-14">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-6 lg:mb-12">
          <div>
            <h1 className="font-display text-5xl leading-none text-brown-dark lg:text-8xl">Nossos cafés</h1>
            <p className="mt-3 max-w-lg font-body text-lg leading-snug text-brown lg:mt-5 lg:text-xl">Torrados na La Regence. Diga como você prepara e a gente mói certo.</p>
          </div>
          {(products.length > SEARCH_FROM || term) && (
            <div className="relative w-full sm:w-80" id="buscar">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" aria-label="Buscar na loja" placeholder="Buscar na loja" value={term} onChange={(e) => search(e.target.value)} className="h-12 rounded-full bg-card pl-12 text-base md:text-base" />
            </div>
          )}
        </header>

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
            <div className="border-y border-cream-500">
              <RowLink large to="/assinatura" photo={CLUB_PHOTO.url} title="Receba todo mês" text={`Clube a partir de ${formatBRL(CLUB_FROM_PRICE)}, com frete incluído`} />
            </div>
            {others.length > 0 && (
              <div>
                <h2 className="mb-6 font-display text-3xl text-brown-dark lg:text-5xl">Para acompanhar o café</h2>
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
