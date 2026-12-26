import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrewList } from "@/components/home/BrewMethods";
import LabelTable from "@/components/LabelTable";
import PanelPhoto from "@/components/PanelPhoto";
import type { Produto } from "@/hooks/useProdutos";
import { isCoffee } from "@/lib/catalog";
import { GRAMS_PER_CUP } from "@/lib/clubPlans";
import { altitude, placeName } from "@/lib/coffeeText";
import { packArt } from "@/lib/packArt";
import { localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";
import { SHIPPING_TABLE, beanOf, cupsOf } from "@/lib/storeTables";

/** Name of the roast and how many of the four marks of the pack it fills. */
const ROASTS: Record<string, { label: string; marks: number }> = {
  clara: { label: "Clara", marks: 1 }, media: { label: "Média", marks: 2 }, media_escura: { label: "Média escura", marks: 3 }, escura: { label: "Escura", marks: 4 },
};
const ROAST_MARKS = 4;

const PROFILE: { key: "docura" | "corpo" | "acidez" | "retrogosto"; label: string }[] = [
  { key: "docura", label: "Doçura" },
  { key: "corpo", label: "Corpo" },
  { key: "acidez", label: "Acidez" },
  { key: "retrogosto", label: "Retrogosto" },
];

const Roast = ({ roast }: { roast: string }) => {
  const known = ROASTS[roast];
  if (!known) return <>{roast}</>;
  return <>{known.label} <span aria-hidden="true" className="ml-1 tracking-[0.15em]">{"◆".repeat(known.marks)}{"◇".repeat(ROAST_MARKS - known.marks)}</span></>;
};

const link = "font-semibold text-gold-ink underline underline-offset-4";

/** What the pack and the catalogue say. A line without information is left out instead of shown empty. */
function factsOf(product: Produto): [string, ReactNode][] {
  const cups = cupsOf(product.nome);
  return ([
    ["Grão", product.origem || product.variedade ? null : beanOf(product.slug)],
    ["Origem", product.origem && placeName(product.origem)],
    ["Altitude", product.altitude && altitude(product.altitude)],
    ["Variedade", product.variedade],
    ["Processo", product.processo],
    ["Safra", product.safra],
    ["Torra", product.tipo_torra ? <Roast key="torra" roast={product.tipo_torra} /> : null],
    ["Nota SCA", product.sca_score ? `${product.sca_score} pontos` : null],
    ["Rende", cups ? `Cerca de ${cups} xícaras` : null],
  ] as [string, ReactNode][]).filter((fact) => Boolean(fact[1]));
}

const pad = "px-4 pb-4 pt-3.5 lg:px-[4.5vw] lg:pb-10 lg:pt-8";

/** What this coffee is, told beside someone who drinks it. */
export const AboutPanel = ({ product }: { product: Produto }) => {
  const about = product.descricao || product.descricao_sensorial;
  const profile = PROFILE.filter((item) => product[item.key]);
  const person = packArt(product.slug)?.person;
  const title = <h2 className="type-sub text-plum">{isCoffee(product) ? "Sobre o café" : "Sobre o produto"}</h2>;
  const bars = profile.length > 0 && (
    <dl className="mt-3 grid shrink-0 gap-y-2.5 font-body text-[15px] text-brown lg:mt-6 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-4 lg:text-base">
      {profile.map((item) => (
        <div key={item.key}>
          <dt>{item.label}</dt>
          <dd className="mt-1 flex gap-1">
            <span className="sr-only">{product[item.key]} de 5</span>
            {[1, 2, 3, 4, 5].map((n) => <span key={n} aria-hidden="true" className={`h-2 flex-1 rounded-full ${n <= (product[item.key] ?? 0) ? "bg-marigold" : "bg-cream-500"}`} />)}
          </dd>
        </div>
      ))}
    </dl>
  );
  const text = about && <p className="mt-1 max-w-prose text-pretty font-body text-base leading-snug text-brown low:text-[15px] lg:mt-3 lg:text-lg lg:leading-relaxed">{about}</p>;
  const photo = person && <img src={person.url} srcSet={localSrcSet(person.url)} sizes="(min-width: 1024px) 44vw, 92vw" alt={person.alt_text ?? ""} loading="lazy" decoding="async" width={1200} height={1600} className={cn("rounded-2xl bg-photo object-cover", bars ? "aspect-[3/4] w-full" : "h-0 min-h-[8rem] w-full flex-1 object-[50%_42%] low:aspect-[3/4] low:h-auto low:min-h-0 low:w-[50%] low:flex-none lg:min-h-[16rem]")} />;
  // With the bars of the taste there is a lot to say: the photo goes to the side and stays whole.
  if (bars) {
    return (
      <div className={pad}>
        <div className="grid grid-cols-[46%_1fr] items-center gap-4 low:grid-cols-[40%_1fr] lg:grid-cols-[40%_1fr] lg:gap-8">{photo}<div>{title}{bars}</div></div>
        <div className="mt-2 lg:mt-6">{text}</div>
      </div>
    );
  }
  return <div className={`flex h-full flex-col gap-3 low:flex-row low:items-center low:gap-4 ${pad}`}>{photo}<div>{title}{text}</div></div>;
};

/** The sheet of the coffee, on the label of the pack, and what goes with it. */
export const SheetPanel = ({ product, children }: { product: Produto; children?: ReactNode }) => (
  <div className={`flex h-full flex-col low:!pb-2.5 low:!pt-2.5 ${pad}`}>
    <LabelTable caption="Ficha do café" rows={factsOf(product)} />
    <PanelPhoto src="/images/loja/verde-e-torrado-800.webp" />
    {children && <div className="mt-4 shrink-0 mid:mt-3 low:mt-2">{children}</div>}
  </div>
);

export const BrewPanel = () => (
  <div className="flex h-full flex-col bg-paper px-4 pb-4 pt-3 lg:px-[4.5vw] lg:pb-10 lg:pt-8">
    <BrewList className="border-t-0" />
    <p className="mt-2.5 font-body text-[15px] leading-snug text-brown lg:mt-5 lg:text-lg"><strong className="font-semibold text-brown-dark">{GRAMS_PER_CUP} g de café para 100 ml de água.</strong> Guarde no próprio pacote, bem fechado, e tome em até 30 dias.</p>
  </div>
);

export const DeliveryPanel = ({ calculator }: { calculator: (rules: ReactNode) => ReactNode }) => (
  <div className={`flex h-full flex-col ${pad}`}>
    {calculator(<LabelTable {...SHIPPING_TABLE} className="mt-3 low:mt-2 lg:mt-6" />)}
    <p className="mt-3 font-body text-base leading-snug text-brown lg:mt-6">O código de rastreio chega no seu e-mail quando o pacote sai. Mudou de ideia? Você tem 7 dias depois de receber. <Link to="/trocas" className={link}>Como devolver</Link></p>
    <PanelPhoto name="entrega" className="object-[50%_33%]" />
  </div>
);
