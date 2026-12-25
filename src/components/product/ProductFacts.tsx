import type { Produto } from "@/hooks/useProdutos";

const ROAST_LABELS: Record<string, string> = { clara: "Clara", media: "Média", media_escura: "Média escura", escura: "Escura" };

const PROFILE: { key: "docura" | "corpo" | "acidez" | "retrogosto"; label: string }[] = [
  { key: "docura", label: "Doçura" },
  { key: "corpo", label: "Corpo" },
  { key: "acidez", label: "Acidez" },
  { key: "retrogosto", label: "Retrogosto" },
];

/** What is known about the coffee. A line without information is left out instead of shown empty. */
const ProductFacts = ({ product }: { product: Produto }) => {
  const facts = [
    ["Origem", product.origem],
    ["Altitude", product.altitude],
    ["Variedade", product.variedade],
    ["Processo", product.processo],
    ["Safra", product.safra],
    ["Torra", product.origem && product.tipo_torra ? ROAST_LABELS[product.tipo_torra] ?? product.tipo_torra : null],
    ["Pontuação SCA", product.sca_score ? `${product.sca_score} pontos` : null],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  const profile = PROFILE.filter((item) => product[item.key]);

  if (!product.descricao && facts.length === 0 && profile.length === 0) return null;

  return (
    <section className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      {product.descricao && (
        <div>
          <h2 className="font-display text-2xl font-semibold text-brown-dark lg:text-3xl">Sobre este produto</h2>
          <p className="mt-4 max-w-prose font-body text-base leading-relaxed text-brown">{product.descricao}</p>
          {product.descricao_sensorial && <p className="mt-3 max-w-prose font-body text-base leading-relaxed text-brown">{product.descricao_sensorial}</p>}
        </div>
      )}
      <div className="space-y-8">
        {profile.length > 0 && (
          <dl className="space-y-3">
            {profile.map((item) => (
              <div key={item.key} className="grid grid-cols-[7rem_1fr] items-center gap-4 font-body text-[15px]">
                <dt className="text-brown">{item.label}</dt>
                <dd className="flex gap-1.5">
                  <span className="sr-only">{product[item.key]} de 5</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} aria-hidden="true" className={`h-2 flex-1 rounded-full ${n <= (product[item.key] ?? 0) ? "bg-gold" : "bg-cream-400"}`} />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {facts.length > 0 && (
          <dl className="divide-y divide-cream-500 border-y border-cream-500">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3 font-body text-[15px]">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium text-brown-dark">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
};

export default ProductFacts;
