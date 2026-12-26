import type { Database } from "@/integrations/supabase/types";
import { BREW_METHODS, type Grind } from "./grind";

export type PlanKey = Database["public"]["Enums"]["tipo_assinatura"];

export interface ClubPlan {
  /** Value of the database enum. WHY: the enum names (mensal…) are old slots; every plan is billed monthly. */
  tipo: PlanKey;
  label: string;
  /** Price per month in reais. The charge itself comes from the price registered at Stripe. */
  price: number;
  packs: number;
  summary: string;
  highlight?: string;
}

export const PACK_GRAMS = 250;
/** Proportion printed on the pack: 10 g of coffee for each 100 ml of water. */
export const GRAMS_PER_CUP = 10;

export const CLUB_PLANS: readonly ClubPlan[] = [
  { tipo: "mensal", label: "Explorador", price: 59, packs: 1, summary: "Para quem toma uma xícara por dia" },
  { tipo: "trimestral", label: "Connoisseur", price: 99.9, packs: 2, summary: "Para quem toma duas por dia ou divide o café em casa", highlight: "Nossa sugestão" },
  { tipo: "semestral", label: "Sommelier", price: 129.9, packs: 3, summary: "Para a casa cheia ou o escritório" },
];

export const CLUB_FROM_PRICE = Math.min(...CLUB_PLANS.map((plan) => plan.price));

export function cupsPerMonth(plan: Pick<ClubPlan, "packs">): number {
  return Math.round((plan.packs * PACK_GRAMS) / GRAMS_PER_CUP);
}

/**
 * Plan that covers a month of coffee.
 * @example planForCups(2).label // "Connoisseur" (600 g a month ≈ 2 packs)
 */
export function planForCups(cupsPerDay: number): ClubPlan {
  const packs = Math.round((Math.max(1, cupsPerDay) * 30 * GRAMS_PER_CUP) / PACK_GRAMS);
  return CLUB_PLANS.find((plan) => plan.packs >= packs) ?? CLUB_PLANS[CLUB_PLANS.length - 1];
}

export function planFromParam(value: string | null): PlanKey | null {
  return CLUB_PLANS.find((plan) => plan.tipo === value)?.tipo ?? null;
}

/** Address of the club with the choices already made. The plan is confirmed there, before any payment. */
export function clubLink(plan: PlanKey, slug: string, grind: Grind | null): string {
  const method = BREW_METHODS.find((item) => item.grind === grind);
  return `/assinatura?${new URLSearchParams({ plano: plan, cafe: slug, ...(method ? { preparo: method.id } : {}) })}#planos`;
}
