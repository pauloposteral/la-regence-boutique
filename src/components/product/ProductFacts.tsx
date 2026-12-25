import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Disclosure from "@/components/Disclosure";
import LabelTable from "@/components/LabelTable";
import type { Produto } from "@/hooks/useProdutos";
import { isCoffee } from "@/lib/catalog";
import { GRAMS_PER_CUP } from "@/lib/clubPlans";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { FREE_SHIPPING } from "@/lib/storeInfo";
import { beanOf, cupsOf } from "@/lib/storeTables";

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

/** @example placeName("Campestre-MG") // "Campestre, MG" */
export const placeName = (text: string) => text.replace(/\s*-\s*([A-Z]{2})$/, ", $1");
/** @example altitude("1370m") // "1.370 m" */
export const altitude = (text: string) => text.replace(/^(\d{1,2})\.?(\d{3})\s*m$/i, "$1.$2 m");

const link = "font-semibold text-gold-ink underline underline-offset-4";

/** What is known about the coffee, one subject at a time. A line without information is left out instead of shown empty. */
const ProductFacts = ({ product }: { product: Produto }) => {
  const cups = cupsOf(product.nome);
  const facts: [string, ReactNode][] = ([
    ["Grão", product.origem || product.variedade ? null : beanOf(product.slug)],
    ["Origem", product.origem && placeName(product.origem)],
    ["Altitude", product.altitude && altitude(product.altitude)],
    ["Variedade", product.variedade],
    ["Processo", product.processo],
    ["Safra", product.safra],
    ["Torra", product.tipo_torra ? <Roast key="torra" roast={product.tipo_torra} /> : null],
    ["Pontuação SCA", product.sca_score ? `${product.sca_score} pontos` : null],
    ["Rende", cups ? `Cerca de ${cups} xícaras` : null],
  ] as [string, ReactNode][]).filter((fact) => Boolean(fact[1]));
  const profile = PROFILE.filter((item) => product[item.key]);
  const coffee = isCoffee(product);
  const about = product.descricao || product.descricao_sensorial;

  return (
    <div className="border-t border-cream-500">
      {about && (
        <Disclosure title={coffee ? "Sobre o café" : "Sobre o produto"} open>
          <p className="max-w-prose">{about}</p>
          {profile.length > 0 && (
            <dl className="mt-6 space-y-3">
              {profile.map((item) => (
                <div key={item.key} className="grid grid-cols-[7rem_1fr] items-center gap-4 text-[15px]">
                  <dt>{item.label}</dt>
                  <dd className="flex gap-1.5">
                    <span className="sr-only">{product[item.key]} de 5</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} aria-hidden="true" className={`h-2 flex-1 rounded-full ${n <= (product[item.key] ?? 0) ? "bg-marigold" : "bg-cream-500"}`} />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Disclosure>
      )}

      {coffee && facts.length > 0 && (
        <LabelTable className="my-5" caption="Ficha do café" rows={facts} />
      )}

      {coffee && (
        <Disclosure title="Como preparar">
          <p>Use {GRAMS_PER_CUP} g de café para cada 100 ml de água.</p>
          <LabelTable className="mt-4" caption="Moagem para cada preparo" captionHidden head={["Preparo", "Moagem", "Dica"]} rows={BREW_METHODS.map((method) => [method.label, GRIND_LABELS[method.grind], method.tip])} />
          <p className="mt-5">Guarde no próprio pacote, bem fechado, em lugar seco e longe da luz. Depois de aberto, o melhor é tomar em até 30 dias.</p>
        </Disclosure>
      )}

      <Disclosure title="Entrega e devolução">
        <p>Entregamos em todo o Brasil. O frete é grátis a partir de {formatBRL(FREE_SHIPPING.saoPaulo)} no estado de São Paulo e de {formatBRL(FREE_SHIPPING.brazil)} no resto do país. O código de rastreio chega no seu e-mail quando o pacote sai.</p>
        <p className="mt-3">Você pode desistir da compra em até 7 dias depois de receber. <Link to="/trocas" className={link}>Como devolver</Link></p>
      </Disclosure>
    </div>
  );
};

export default ProductFacts;
