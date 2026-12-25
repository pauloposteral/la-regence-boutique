import { Link } from "react-router-dom";
import Disclosure from "@/components/Disclosure";
import type { Produto } from "@/hooks/useProdutos";
import { isCoffee } from "@/lib/catalog";
import { GRAMS_PER_CUP } from "@/lib/clubPlans";
import { BREW_METHODS, GRIND_LABELS } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { FREE_SHIPPING } from "@/lib/storeInfo";

const ROAST_LABELS: Record<string, string> = { clara: "Clara", media: "Média", media_escura: "Média escura", escura: "Escura" };

const PROFILE: { key: "docura" | "corpo" | "acidez" | "retrogosto"; label: string }[] = [
  { key: "docura", label: "Doçura" },
  { key: "corpo", label: "Corpo" },
  { key: "acidez", label: "Acidez" },
  { key: "retrogosto", label: "Retrogosto" },
];

const link = "font-semibold text-gold-ink underline underline-offset-4";
const table = "divide-y divide-cream-500 text-[15px]";

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-6 py-3">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-medium text-brown-dark">{value}</dd>
  </div>
);

/** What is known about the coffee, one subject at a time. A line without information is left out instead of shown empty. */
const ProductFacts = ({ product }: { product: Produto }) => {
  const facts = [
    ["Origem", product.origem],
    ["Altitude", product.altitude],
    ["Variedade", product.variedade],
    ["Processo", product.processo],
    ["Safra", product.safra],
    ["Torra", product.tipo_torra ? ROAST_LABELS[product.tipo_torra] ?? product.tipo_torra : null],
    ["Pontuação SCA", product.sca_score ? `${product.sca_score} pontos` : null],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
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
                      <span key={n} aria-hidden="true" className={`h-1.5 flex-1 rounded-full ${n <= (product[item.key] ?? 0) ? "bg-gold-ink" : "bg-cream-500"}`} />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Disclosure>
      )}

      {coffee && facts.length > 0 && (
        <Disclosure title="Ficha do café">
          <dl className={table}>{facts.map(([label, value]) => <Fact key={label} label={label} value={value} />)}</dl>
        </Disclosure>
      )}

      {coffee && (
        <Disclosure title="Como preparar">
          <p>Use {GRAMS_PER_CUP} g de café para cada 100 ml de água.</p>
          <dl className="mt-4 space-y-4">
            {BREW_METHODS.map((method) => (
              <div key={method.id}>
                <dt className="font-semibold text-brown-dark">{method.label}</dt>
                <dd>{method.grind === "graos" ? "" : `Moagem ${GRIND_LABELS[method.grind].toLowerCase()}. `}{method.tip}</dd>
              </div>
            ))}
          </dl>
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
