/**
 * Preços do Stripe que pertencem ao Clube → plano no banco.
 * WHY: a mesma conta do Stripe cobra outros produtos. Só estes preços são assinatura de café; o resto
 * não pode virar assinante, gerar entrega nem receber e-mail pedindo endereço.
 * Ao mudar o valor de um plano, acrescente o preço novo e mantenha o antigo, que segue nos assinantes atuais.
 */
export const CLUB_PRICES: Readonly<Record<string, "mensal" | "trimestral" | "semestral">> = {
  price_1Ts5aMK7VFRW1YcZViWs8hXH: "mensal",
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
