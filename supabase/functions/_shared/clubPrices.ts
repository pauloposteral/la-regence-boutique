type ClubPlanKey = "mensal" | "trimestral" | "semestral";

/** What a new member pays, in reais. `valor` repeats `CLUB_PLANS` of the store; a test keeps the two together. */
export const CLUB_CHECKOUT: Readonly<Record<ClubPlanKey, { priceId: string; valor: number }>> = {
  mensal: { priceId: "price_1Ts5aMK7VFRW1YcZViWs8hXH", valor: 59 },
  trimestral: { priceId: "price_1UqrT5K7VFRW1YcZXFGUcwD6", valor: 99.9 },
  semestral: { priceId: "price_1UqrT5K7VFRW1YcZN1nDAsRp", valor: 129.9 },
};

/**
 * Preços do Stripe que pertencem ao Clube → plano no banco.
 * WHY: a mesma conta do Stripe cobra outros produtos. Só estes preços são assinatura de café; o resto
 * não pode virar assinante, gerar entrega nem receber e-mail pedindo endereço.
 * Ao mudar o valor de um plano, acrescente o preço novo e mantenha o antigo, que segue nos assinantes atuais.
 */
export const CLUB_PRICES: Readonly<Record<string, ClubPlanKey>> = {
  [CLUB_CHECKOUT.mensal.priceId]: "mensal",
  [CLUB_CHECKOUT.trimestral.priceId]: "trimestral",
  [CLUB_CHECKOUT.semestral.priceId]: "semestral",
  // Until 26/12/2026: R$ 109 and R$ 189.
  price_1Ts5aNK7VFRW1YcZiDHE58aM: "trimestral",
  price_1Ts5aOK7VFRW1YcZarRopK2n: "semestral",
};

interface SubscriptionLike {
  items?: { data?: { price?: { id?: string } | null }[] };
}

/** Plano do Clube de uma assinatura do Stripe; null quando ela é de outro produto. */
export function clubPlanOf(subscription: SubscriptionLike | null | undefined) {
  const priceId = subscription?.items?.data?.[0]?.price?.id;
  return priceId && Object.prototype.hasOwnProperty.call(CLUB_PRICES, priceId) ? CLUB_PRICES[priceId] : null;
}

interface StripePriceLike {
  active?: boolean | null;
  unit_amount?: number | null;
  product?: unknown;
}

const reais = (value: number) => `R$ ${value.toFixed(2).replace(".", ",")}`;

/**
 * Why nobody can subscribe at this price, or null when it is fine.
 * WHY: in December 2026 the three prices were found switched off at Stripe, and the store kept showing them.
 */
export function clubPriceProblem(price: StripePriceLike, valor: number): string | null {
  if (price.active === false) return "o preço está desativado no Stripe e ninguém consegue assinar";
  if ((price.product as { active?: unknown } | null | undefined)?.active === false) return "o produto está desativado no Stripe e ninguém consegue assinar";
  if (price.unit_amount !== Math.round(valor * 100)) return `a loja mostra ${reais(valor)} e o Stripe cobra ${reais((price.unit_amount ?? 0) / 100)}`;
  return null;
}
