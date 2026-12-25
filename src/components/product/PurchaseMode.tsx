import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { choiceRow } from "@/lib/choice";
import { CLUB_PLANS, CLUB_FROM_PRICE, clubLink } from "@/lib/clubPlans";
import type { Grind } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

export type Mode = "uma_vez" | "todo_mes";

/** Buy once or receive every month, side by side and with the whole price of each. */
export const PurchaseMode = ({ mode, onChange, price }: { mode: Mode; onChange: (mode: Mode) => void; price: number }) => {
  const options: { value: Mode; label: string; price: number; detail: string }[] = [
    { value: "uma_vez", label: "Comprar uma vez", price, detail: "mais o frete" },
    { value: "todo_mes", label: "Receber todo mês", price: CLUB_FROM_PRICE, detail: "frete incluído" },
  ];
  return (
    <fieldset className="mt-5 lg:mt-8">
      <legend className="sr-only">Comprar uma vez ou receber todo mês</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {options.map((option) => (
          <label key={option.value} className={choiceRow(mode === option.value, "flex flex-col p-3 leading-snug sm:p-4")}>
            <input type="radio" name="compra" checked={mode === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            <span className="text-[15px] font-semibold text-brown-dark sm:text-base">{option.label}</span>
            <span className="text-[15px] tabular-nums text-brown">{formatBRL(option.price)}</span>
            <span className="text-sm text-muted-foreground">{option.detail}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

/** The plans of the club as a quantity: how many packs a month. */
export const MonthlyOffer = ({ slug, grind }: { slug: string; grind: Grind | null }) => (
  <div className="mt-6">
    <h2 className="font-body text-base font-semibold text-brown-dark lg:text-base">Quantos pacotes por mês?</h2>
    <ul className="mt-2 divide-y divide-cream-500 border-y border-cream-500">
      {CLUB_PLANS.map((plan) => (
        <li key={plan.tipo}>
          <Link to={clubLink(plan.tipo, slug, grind)} className="group flex min-h-16 items-center justify-between gap-3 py-2 font-body text-brown-dark">
            <span className="leading-snug">
              <strong className="block text-base font-semibold">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`} de 250 g</strong>
              <span className="text-sm text-muted-foreground">Plano {plan.label}</span>
            </span>
            <span className="flex items-center gap-3 font-display text-xl tabular-nums">
              {formatBRL(plan.price)} <ArrowRight className="h-5 w-5 text-gold-ink transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
    <p className="mt-3 font-body text-sm leading-relaxed text-muted-foreground">Cobrado todo mês no cartão. Você confere o endereço antes de pagar e cancela quando quiser.</p>
  </div>
);
