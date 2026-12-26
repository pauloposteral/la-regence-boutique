import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import ColorBand from "@/components/ColorBand";
import BrewMethods from "@/components/home/BrewMethods";
import CoffeeCard from "@/components/product/CoffeeCard";
import LabelTable from "@/components/LabelTable";
import Deck, { type DeckPanel } from "@/components/layout/Deck";
import Layout from "@/components/layout/Layout";
import PackPhoto from "@/components/product/PackPhoto";
import SEOBreadcrumb from "@/components/SEOBreadcrumb";
import SEOHead from "@/components/SEOHead";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProdutos, type Produto } from "@/hooks/useProdutos";
import { SEARCH_FROM, isCoffee, sortForStorefront } from "@/lib/catalog";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { CLUB_ART } from "@/lib/packArt";
import { seoFor } from "@/lib/seoPages";
import { absoluteUrl } from "@/lib/storeInfo";
import { coffeesTable } from "@/lib/storeTables";
import { coffeeListJsonLd } from "@/lib/structuredData";

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function matches(product: Produto, term: string): boolean {
  return [product.nome, product.origem ?? "", product.categoria?.nome ?? "", ...(product.notas_sensoriais ?? [])].some((text) => plain(text).includes(term));
}

/** Whole packs side by side; from the third on, the row moves to the side on the phone. */
const Shelf = ({ title, products, eager = false }: { title: string; products: Produto[]; eager?: boolean }) => (
  <ul aria-label={title} className="grid h-full snap-x snap-mandatory auto-cols-[calc(50%-0.375rem)] grid-flow-col grid-rows-[minmax(0,1fr)] gap-3 overflow-x-auto [scrollbar-width:none] lg:h-auto lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-2 lg:gap-6 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
    {products.map((product, i) => <li key={product.id} className="arrives min-h-0 snap-start"><CoffeeCard product={product} order={i} eager={eager && i < 2} /></li>)}
  </ul>
);

const column = "mx-auto w-full max-w-[90rem] px-4 lg:px-[4.5vw]";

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
  const pair = coffees.slice(0, 2);
  const comparison = term ? null : coffeesTable(pair);

  const searchField = (products.length > SEARCH_FROM || term) && (
    <div className="relative mb-3 w-full shrink-0 sm:w-80 lg:mb-8" id="buscar">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input type="search" aria-label="Buscar na loja" placeholder="Buscar na loja" value={term} onChange={(e) => search(e.target.value)} className="h-12 rounded-full bg-card pl-12 text-base md:text-base" />
    </div>
  );

  const shelf = isLoading ? (
    <div className="grid h-full grid-cols-2 gap-3 lg:h-[27rem] lg:gap-6" aria-busy="true" aria-label="Carregando os cafés">
      {[0, 1].map((i) => <div key={i} className="animate-pulse rounded-3xl bg-cream-400 motion-reduce:animate-none" />)}
    </div>
  ) : isError ? (
    <div className="flex h-full flex-col items-center justify-center py-8 text-center">
      <p className="font-body text-lg text-brown">Não conseguimos carregar a loja agora.</p>
      <Button className="mt-5" onClick={() => void refetch()}>Tentar de novo</Button>
    </div>
  ) : empty ? (
    <div className="flex h-full flex-col items-center justify-center py-8 text-center">
      <TiaoPose pose="atencao" size={128} />
      <p className="mt-4 font-body text-lg text-brown" role="status">{term ? `Nada encontrado para “${term}”.` : "A loja está sem produtos no momento."}</p>
      {term && <Button variant="outline" className="mt-5" onClick={() => search("")}>Ver a loja toda</Button>}
    </div>
  ) : <Shelf title="Cafés" products={coffees.length > 0 ? coffees : others} eager />;

  const panels: DeckPanel[] = [
    {
      id: "cafes", label: "Cafés",
      content: (
        <div className={`${column} flex h-full flex-col pb-9 pt-4 lg:block lg:h-auto lg:pb-8 lg:pt-14`}>
          {searchField}
          <div className="min-h-0 flex-1">{shelf}</div>
          <Link to="/assinatura" className="group mt-3 flex shrink-0 items-center gap-3 rounded-3xl bg-cherry px-4 py-2.5 font-body leading-tight text-cream-100 lg:mt-6 lg:gap-8 lg:px-9 lg:py-5">
            <span className="block h-14 w-16 shrink-0 lg:h-28 lg:w-36"><PackPhoto art={CLUB_ART} sizes="(min-width: 1024px) 9rem, 4rem" /></span>
            <span className="min-w-0 flex-1"><strong className="type-tile block text-label lg:!text-[2.6rem]">Receba todo mês</strong><span className="mt-0.5 block text-[15px] lg:mt-2 lg:text-xl">Desde {formatBRL(CLUB_FROM_PRICE)}, com o frete</span></span>
            <ArrowRight className="h-6 w-6 shrink-0 text-label transition-transform group-hover:translate-x-1 lg:h-8 lg:w-8" aria-hidden="true" />
          </Link>
        </div>
      ),
    },
    ...(comparison && pair.length === 2 ? [{
      id: "lado-a-lado", label: "Lado a lado",
      content: (
        <div className={`${column} flex h-full flex-col pb-9 pt-4 mid:pb-8 mid:pt-3 lg:block lg:h-auto lg:pb-16 lg:pt-0`}>
          <LabelTable className="my-auto" captionHidden="phone" caption={comparison.caption} rows={comparison.rows} head={["", ...pair.map((coffee) => (
            <Link key={coffee.id} to={`/cafe/${coffee.slug}`} className="block underline-offset-4 hover:underline">
              <span className="mb-1.5 block h-[clamp(3.5rem,12svh,8rem)] mid:h-11 low:hidden lg:hidden"><PackPhoto slug={coffee.slug} photo={coffee.imagens?.[0]?.url} sizes="30vw" className="object-left-bottom" /></span>
              {comparison.head[pair.indexOf(coffee) + 1]}
            </Link>
          ))]} />
        </div>
      ),
    }] : []),
    { id: "moagem", label: "Moagem", content: <BrewMethods /> },
    ...(others.length > 0 && coffees.length > 0 ? [{
      id: "acompanhar", label: "Para acompanhar",
      content: (
        <div className={`${column} flex h-full flex-col pb-9 pt-4 lg:block lg:h-auto lg:pb-16 lg:pt-14`}>
          <h2 className="mb-3 type-sub text-plum lg:mb-8">Para acompanhar o café</h2>
          <div className="min-h-0 flex-1"><Shelf title="Para acompanhar o café" products={others} /></div>
        </div>
      ),
    }] : []),
  ];

  return (
    <Layout>
      <SEOHead {...seoFor("/cafes")} {...(products.length > 0 ? { jsonLd: coffeeListJsonLd(sortForStorefront(products).filter(isCoffee).map((coffee) => ({ slug: coffee.slug, name: coffee.nome }))) } : {})} />
      <SEOBreadcrumb items={[{ name: "Início", url: absoluteUrl("/") }, { name: "Cafés", url: absoluteUrl("/cafes") }]} />
      <ColorBand tone="marigold" title="Nossos cafés" photo="/images/loja/ramo-de-cafe-800.webp" photoClass="object-[50%_28%]"><p>Torrados aqui na casa e moídos na medida do seu preparo.</p></ColorBand>
      <Deck label="Cafés da loja" panels={panels} />
    </Layout>
  );
};

export default CafesPage;
