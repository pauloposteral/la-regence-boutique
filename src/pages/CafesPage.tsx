import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import CoffeeCard from "@/components/product/CoffeeCard";
import Layout from "@/components/layout/Layout";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import StoreBreadcrumb from "@/components/StoreBreadcrumb";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProdutos, type Produto } from "@/hooks/useProdutos";
import { isCoffee, sortForStorefront } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/storeInfo";

/** Below this many products the shelves are quicker to read than a search box. */
const SEARCH_FROM = 8;

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function matches(product: Produto, term: string): boolean {
  return [product.nome, product.origem ?? "", product.categoria?.nome ?? "", ...(product.notas_sensoriais ?? [])].some((text) => plain(text).includes(term));
}

const Shelf = ({ title, products, eager = false }: { title: string; products: Produto[]; eager?: boolean }) => (
  <section className="mb-14 lg:mb-20">
    <h2 className="mb-6 font-display text-2xl font-semibold text-brown-dark lg:text-4xl">{title}</h2>
    <div className={`grid gap-5 sm:grid-cols-2 lg:gap-8 ${products.length > 2 ? "lg:grid-cols-3" : ""}`}>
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

      <div className="container mx-auto px-5 lg:px-8">
        <StoreBreadcrumb current="Cafés" />
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6 lg:mb-14">
          <div>
            <h1 className="font-display text-4xl font-semibold text-brown-dark lg:text-6xl">Nossos cafés</h1>
            <p className="mt-3 max-w-lg font-body text-base leading-relaxed text-brown lg:text-lg">Torrados na La Regence. Escolha o seu e diga como você prepara, que a gente mói certo.</p>
          </div>
          {(products.length > SEARCH_FROM || term) && (
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" aria-label="Buscar na loja" placeholder="Buscar na loja" value={term} onChange={(e) => search(e.target.value)} className="h-12 rounded-full bg-card pl-11 font-body text-base" />
            </div>
          )}
        </header>

        {isLoading ? (
          <div className="mb-20 grid gap-5 sm:grid-cols-2 lg:gap-8" aria-busy="true" aria-label="Carregando os cafés">
            {[0, 1].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-cream-300" />)}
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
          <>
            {coffees.length > 0 && <Shelf title="Cafés" products={coffees} eager />}
            {others.length > 0 && <Shelf title="Para acompanhar o café" products={others} />}
          </>
        )}
      </div>
    </Layout>
  );
};

export default CafesPage;
