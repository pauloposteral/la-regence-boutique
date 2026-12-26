import { Link } from "react-router-dom";
import { choiceRow } from "@/lib/choice";
import { CLUB_PLANS, CLUB_FROM_PRICE, clubLink } from "@/lib/clubPlans";
import type { Grind } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

export type Mode = "uma_vez" | "todo_mes";

/** Buy once or receive every month, side by side and with the whole price of each. */
export const PurchaseMode = ({ mode, onChange, price }: { mode: Mode; onChange: (mode: Mode) => void; price: number }) => {
  const options: { value: Mode; label: string; price: number; detail: string }[] = [
    { value: "uma_vez", label: "Comprar uma vez", price, detail: "mais frete" },
    { value: "todo_mes", label: "Receber todo mês", price: CLUB_FROM_PRICE, detail: "com frete" },
  ];
  return (
    <fieldset>
      <legend className="sr-only">Comprar uma vez ou receber todo mês</legend>
      <div className="grid grid-cols-2 gap-1.5 lg:gap-2.5">
        {options.map((option) => (
          <label key={option.value} className={choiceRow(mode === option.value, "flex flex-col px-3 py-2 leading-tight sm:p-4 sm:leading-snug")}>
            <input type="radio" name="compra" checked={mode === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            <span className="text-[15px] font-semibold text-brown-dark sm:text-base">{option.label}</span>
            <span className="text-[0.875rem] tabular-nums text-brown sm:text-[15px]">{formatBRL(option.price)} <span className="text-muted-foreground">{option.detail}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

/** The plans of the club as a quantity: how many packs a month. */
export const MonthlyOffer = ({ slug, grind }: { slug: string; grind: Grind | null }) => (
  <div>
    <h2 className="font-body text-base font-semibold text-brown-dark lg:text-base">Quantos pacotes por mês?</h2>
    <ul className="mt-1.5 grid grid-cols-3 gap-1.5 lg:mt-2.5 lg:gap-2">
      {CLUB_PLANS.map((plan) => (
        <li key={plan.tipo}>
          <Link to={clubLink(plan.tipo, slug, grind)} className="flex h-full flex-col rounded-xl bg-cherry px-2.5 py-2 font-body leading-tight text-cream-100 transition-transform active:scale-[0.97] sm:p-4">
            <strong className="text-[15px] font-semibold sm:text-base">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`}</strong>
            <span className="type-tile mt-1 text-label">{formatBRL(plan.price)}</span>
          </Link>
        </li>
      ))}
    </ul>
    <p className="mt-2 font-body text-[0.875rem] leading-snug text-muted-foreground lg:text-sm">Cobrado todo mês no cartão. Cancele quando quiser.</p>
  </div>
);
