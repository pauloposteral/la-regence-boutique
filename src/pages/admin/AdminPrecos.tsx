import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import LabelTable from "@/components/LabelTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CLUB_PLANS } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { DEFAULT_INPUTS, GUESSED, checkInputs, packCost, priceFor, pricingTable, shippingFor, type PricingInputs, type PricingLine } from "../../../supabase/functions/_shared/pricing";

const KEY = "lr:admin:custos";
const FIELDS: { key: keyof PricingInputs; label: string; unit: "R$" | "%"; hint: string }[] = [
  { key: "greenBag", label: "Saca de 60 kg, café verde", unit: "R$", hint: "O que você paga hoje." },
  { key: "roastLoss", label: "Perda na torra", unit: "%", hint: "Quanto o grão emagrece." },
  { key: "pack", label: "Embalagem do pacote", unit: "R$", hint: "Pacote, válvula e rótulo." },
  { key: "box", label: "Caixa do envio", unit: "R$", hint: "Caixa, fita e cartão." },
  { key: "tax", label: "Imposto sobre a venda", unit: "%", hint: "Peça a alíquota ao contador." },
];

/** What was typed here before, in this device. Anything that does not make sense goes back to the first numbers. */
function savedInputs(): PricingInputs {
  try {
    const saved = { ...DEFAULT_INPUTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") } as PricingInputs;
    return checkInputs(saved) ? DEFAULT_INPUTS : saved;
  } catch { return DEFAULT_INPUTS; }
}

const typed = (inputs: PricingInputs) => Object.fromEntries(FIELDS.map(({ key }) => [key, String(inputs[key]).replace(".", ",")])) as Record<keyof PricingInputs, string>;
const read = (text: string) => (text.trim() ? Number(text.replace(/\./g, text.includes(",") ? "" : ".").replace(",", ".")) : Number.NaN);

async function loadCoffees() {
  const { data, error } = await supabase.from("produtos").select("nome, preco, preco_promocional, peso_padrao").eq("ativo", true).gt("peso_padrao", 0).order("nome");
  if (error) throw error;
  return data.map((coffee) => ({ nome: coffee.nome, price: coffee.preco_promocional ?? coffee.preco, grams: Number(coffee.peso_padrao) })).filter(({ grams }) => grams > 0);
}

const Left = ({ left, margin }: PricingLine["near"]) => <><span className="whitespace-nowrap">{formatBRL(left)}</span> <span className="whitespace-nowrap">({Math.round(margin)}%)</span></>;

const AdminPrecos = () => {
  const [inputs, setInputs] = useState(savedInputs);
  const [texts, setTexts] = useState(() => typed(inputs));
  const [margin, setMargin] = useState(30);
  const { data: coffees = [], isError } = useQuery({ queryKey: ["admin-precos"], queryFn: loadCoffees });

  const wanted = Object.fromEntries(FIELDS.map(({ key }) => [key, read(texts[key])])) as unknown as PricingInputs;
  const problem = checkInputs(wanted);
  const change = (key: keyof PricingInputs, text: string) => {
    const next = { ...texts, [key]: text };
    setTexts(next);
    const numbers = Object.fromEntries(FIELDS.map((field) => [field.key, read(next[field.key])])) as unknown as PricingInputs;
    if (checkInputs(numbers)) return;
    setInputs(numbers);
    try { localStorage.setItem(KEY, JSON.stringify(numbers)); } catch { /* WHY: without storage the calculation still works, only until the page closes. */ }
  };

  const { loose, club } = useMemo(() => pricingTable(coffees, CLUB_PLANS.map((plan) => ({ nome: `Clube, ${plan.packs} ${plan.packs === 1 ? "pacote" : "pacotes"}`, price: plan.price, packs: plan.packs })), inputs), [coffees, inputs]);
  const suggested = [
    ...coffees.map((coffee) => ({ nome: coffee.nome, price: priceFor(margin, { goods: packCost(coffee.grams, inputs), payment: "card", shipping: shippingFor(coffee.grams, "near"), shippingOnTop: true }, inputs) })),
    ...CLUB_PLANS.map((plan) => ({ nome: `Clube, ${plan.packs} ${plan.packs === 1 ? "pacote" : "pacotes"}`, price: priceFor(margin, { goods: plan.packs * packCost(250, inputs), payment: "club", shipping: shippingFor(plan.packs * 250, "near"), shippingOnTop: false }, inputs) })),
  ];

  return (
    <div className="max-w-5xl space-y-8 font-body">
      <header>
        <h1 className="type-sub text-plum">Preços</h1>
        <p className="mt-1 max-w-prose text-base text-brown">Mude um custo e veja o que sobra de cada venda. Nada aqui altera a loja.</p>
      </header>

      <form className="grid grid-cols-2 gap-4 rounded-2xl bg-cream-200 p-4 lg:grid-cols-5 lg:p-6" onSubmit={(event) => event.preventDefault()}>
        {FIELDS.map(({ key, label, unit, hint }) => (
          <div key={key}>
            <Label htmlFor={`custo-${key}`} className="text-[15px] font-semibold text-brown-dark">{label}</Label>
            <div className="relative mt-1.5">
              <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brown">{unit}</span>
              <Input id={`custo-${key}`} inputMode="decimal" autoComplete="off" value={texts[key]} onChange={(event) => change(key, event.target.value)} aria-describedby={`custo-${key}-dica`} className="h-12 bg-card pl-11 text-base tabular-nums md:text-base" />
            </div>
            <p id={`custo-${key}-dica`} className="mt-1 text-sm text-brown">{hint}{GUESSED.includes(key) && inputs[key] === DEFAULT_INPUTS[key] ? " Este é um chute." : ""}</p>
          </div>
        ))}
        {problem && <p role="alert" className="text-[15px] font-semibold text-cherry col-span-full">{problem} A tabela ficou com os últimos números certos.</p>}
      </form>

      {isError && <p role="alert" className="text-cherry">Os cafés não carregaram. A tabela mostra só o Clube.</p>}
      <LabelTable
        caption="O que sobra hoje" strong={2}
        head={["", "Café e pacote", "Sobra em São Paulo", "Sobra em outras capitais"]}
        rows={[...loose, ...club].map((line) => [<>{line.nome}<span className="block whitespace-nowrap font-normal">{formatBRL(line.price)}</span></>, formatBRL(line.goods), <Left key="near" {...line.near} />, <Left key="far" {...line.far} />])}
        note="Venda no cartão, com um pedido por caixa. Já saíram café, embalagem, caixa, frete, Stripe e imposto. Falta pagar gás, equipe e aluguel. No Pix, a loja dá 10% e a sobra cai."
      />

      <section>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="sobra" className="text-[15px] font-semibold text-brown-dark">Quero que sobre pelo menos</Label>
            <div className="mt-1.5 flex flex-wrap gap-2" id="sobra" role="group" aria-label="Quanto deve sobrar">
              {[20, 25, 30, 35, 40].map((value) => <Button key={value} type="button" variant={value === margin ? "default" : "outline"} aria-pressed={value === margin} onClick={() => setMargin(value)}>{value}%</Button>)}
            </div>
          </div>
        </div>
        <LabelTable className="mt-4 max-w-2xl" caption={`Preço para sobrar ${margin}%`} head={["", "No cartão, entrega em São Paulo"]} rows={suggested.map(({ nome, price }) => [nome, price === null ? "Não fecha" : formatBRL(price)])} />
      </section>
    </div>
  );
};

export default AdminPrecos;
