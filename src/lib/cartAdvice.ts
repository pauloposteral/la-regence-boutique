import type { CartItem } from "@/contexts/CartContext";
import { CLUB_PLANS, PACK_GRAMS } from "./clubPlans";
import { cartPixTotal, effectivePrice, roundMoney } from "./money";
import { FREE_SHIPPING } from "./storeInfo";

export type Region = "saoPaulo" | "brazil";

export type CartAdvice =
  /** With `packs` more of this item the shipping is free where the customer is. */
  | { kind: "freeShipping"; item: CartItem; packs: number; cost: number; region: Region }
  /** The same quantity exists as a plan of the club, with the shipping in the price. */
  | { kind: "club"; packs: number; price: number };

/** More than this stops being advice and starts being a push. */
const MAX_MORE = 2;

/** CEPs from 01000 to 19999 are all from São Paulo. Without a CEP the store only promises what is true for the whole country. */
export const regionOf = (cep: string): Region => (/^\d{8}$/.test(cep) && cep < "20000000" ? "saoPaulo" : "brazil");

/** What is still missing for the free shipping, measured as the store measures it: after the coupon and after the 10% of the Pix. */
export function missingForFree(subtotal: number, discount: number, region: Region): number {
  return Math.max(0, roundMoney(FREE_SHIPPING[region] - cartPixTotal(subtotal, discount)));
}

/**
 * One piece of advice at a time, and only when it is good for who buys: packs that cost little more because the shipping leaves the bill,
 * or the club for who already takes a plan's quantity. Otherwise the cart stays quiet.
 */
export function adviceFor(items: readonly CartItem[], subtotal: number, discount: number, region: Region, stockOf: (item: CartItem) => number = () => Infinity): CartAdvice | null {
  if (items.length === 0 || !Number.isFinite(subtotal)) return null;
  if (missingForFree(subtotal, discount, region) > 0) {
    const ways = items.flatMap((item) => {
      const price = effectivePrice(item.preco, item.precoPromocional);
      for (let packs = 1; packs <= MAX_MORE; packs++) {
        if (item.quantidade + packs <= stockOf(item) && missingForFree(roundMoney(subtotal + price * packs), discount, region) === 0) return [{ kind: "freeShipping" as const, item, packs, cost: roundMoney(price * packs), region }];
      }
      return [];
    });
    return ways.sort((a, b) => a.cost - b.cost)[0] ?? null;
  }
  const packs = items.filter((item) => item.peso === PACK_GRAMS).reduce((sum, item) => sum + item.quantidade, 0);
  const plan = items.every((item) => item.peso === PACK_GRAMS) ? CLUB_PLANS.find((option) => option.packs === packs) : undefined;
  return plan && plan.price < subtotal - discount ? { kind: "club", packs: plan.packs, price: plan.price } : null;
}
