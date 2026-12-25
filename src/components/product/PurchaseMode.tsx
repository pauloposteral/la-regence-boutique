import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CLUB_PLANS, CLUB_FROM_PRICE, clubLink } from "@/lib/clubPlans";
import type { Grind } from "@/lib/grind";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

export type Mode = "uma_vez" | "todo_mes";

const optionClass = (selected: boolean) =>
  cn("flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 font-body leading-snug transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2",
    selected ? "border-gold bg-gold/10" : "border-cream-400 bg-card hover:border-gold/50");

/** Buy once or receive every month, side by side and with the whole price of each. */
export const PurchaseMode = ({ mode, onChange, price }: { mode: Mode; onChange: (mode: Mode) => void; price: number }) => (
  <fieldset className="mt-6">
    <legend className="sr-only">Comprar uma vez ou receber todo mês</legend>
    <div className="grid gap-2">
      <label className={optionClass(mode === "uma_vez")}>
        <input type="radio" name="compra" checked={mode === "uma_vez"} onChange={() => onChange("uma_vez")} className="h-5 w-5 shrink-0 accent-gold" />
        <span className="flex-1"><span className="block text-base font-semibold text-brown-dark">Comprar uma vez</span><span className="text-sm text-muted-foreground">mais o frete</span></span>
        <span className="text-base font-semibold tabular-nums text-brown-dark">{formatBRL(price)}</span>
      </label>
      <label className={optionClass(mode === "todo_mes")}>
        <input type="radio" name="compra" checked={mode === "todo_mes"} onChange={() => onChange("todo_mes")} className="h-5 w-5 shrink-0 accent-gold" />
        <span className="flex-1"><span className="block text-base font-semibold text-brown-dark">Receber todo mês</span><span className="text-sm text-muted-foreground">frete incluído, cancele quando quiser</span></span>
        <span className="text-right text-base font-semibold tabular-nums text-brown-dark">{formatBRL(CLUB_FROM_PRICE)}</span>
      </label>
    </div>
  </fieldset>
);

/** The plans of the club as a quantity: how many packs a month. */
export const MonthlyOffer = ({ slug, grind }: { slug: string; grind: Grind | null }) => (
  <div className="mt-7">
    <h2 className="font-body text-base font-semibold text-brown-dark lg:text-base">Quantos pacotes por mês?</h2>
    <ul className="mt-3 space-y-2">
      {CLUB_PLANS.map((plan) => (
        <li key={plan.tipo}>
          <Link to={clubLink(plan.tipo, slug, grind)} className="group flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-brown-deep px-5 py-3 font-body text-cream-100">
            <span className="leading-snug">
              <strong className="block text-base font-semibold text-white">{plan.packs === 1 ? "1 pacote" : `${plan.packs} pacotes`}</strong>
              <span className="text-sm text-cream-300">Plano {plan.label}</span>
            </span>
            <span className="flex items-center gap-3 text-right">
              <span className="leading-tight"><strong className="block text-base tabular-nums text-white">{formatBRL(plan.price)}</strong><span className="text-sm text-cream-300">por mês</span></span>
              <ArrowRight className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
    <p className="mt-3 font-body text-sm text-muted-foreground">Cobrado todo mês no cartão. Você confere o endereço antes de pagar.</p>
  </div>
);
