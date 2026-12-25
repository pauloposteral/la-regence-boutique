import { cartPixTotal } from "./money";
import { FREE_SHIPPING } from "./storeInfo";

export interface PackOffer {
  packs: number;
  /** In reais, paying by card. */
  total: number;
  /** Where this quantity already travels for free. */
  freeIn: "saoPaulo" | "brazil" | null;
}

/** Above this it stops being a suggestion and starts being a push. */
const MAX_PACKS = 6;

/**
 * One pack and the smallest quantities that free the shipping.
 * WHY with the Pix price: the free shipping is measured after the 10%, and the promise must hold in both ways of paying.
 */
export function packOffers(unitPrice: number, stock: number): PackOffer[] {
  if (!Number.isFinite(unitPrice) || unitPrice <= 0 || stock < 1) return [];
  const offer = (packs: number): PackOffer => {
    const total = Math.round(unitPrice * packs * 100) / 100;
    const base = cartPixTotal(total, 0);
    return { packs, total, freeIn: base >= FREE_SHIPPING.brazil ? "brazil" : base >= FREE_SHIPPING.saoPaulo ? "saoPaulo" : null };
  };
  const quantities = Array.from({ length: Math.min(MAX_PACKS, stock) }, (_, i) => offer(i + 1));
  const firstFree = (place: "saoPaulo" | "brazil") => quantities.find((item) => item.freeIn === place);
  const chosen = [quantities[0], firstFree("saoPaulo"), firstFree("brazil")].filter((item): item is PackOffer => item !== undefined);
  return chosen.filter((item, i) => chosen.findIndex((other) => other.packs === item.packs) === i);
}
