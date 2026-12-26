/**
 * What is left of each sale, and the price for what should be left. One calculation for the "Preços" page of the admin
 * and for the Tião, who answers the owner on WhatsApp.
 * Everything in reais and in percent (15 is 15%), as the owner says them.
 */
export interface PricingInputs {
  /** Price of a bag of 60 kg of green coffee. */
  greenBag: number;
  /** Weight lost in the roaster. */
  roastLoss: number;
  /** Pack, valve and label of one coffee. */
  pack: number;
  /** Shipping box, tape and card of one delivery. */
  box: number;
  /** Tax over what is charged. */
  tax: number;
}

/**
 * WHY these: bag, loss and pack are what Paulo said on 25/12/2026. Box and tax are guesses, until he and the accountant say theirs.
 */
export const DEFAULT_INPUTS: PricingInputs = { greenBag: 2600, roastLoss: 15, pack: 5, box: 3, tax: 8 };
export const GUESSED: readonly (keyof PricingInputs)[] = ["box", "tax"];
const GREEN_BAG_KG = 60;

/** Published by Stripe for Brazil, read on 25/12/2026: stripe.com/br/pricing. */
export const STRIPE_FEES = {
  card: { percent: 3.99, fixed: 0.39 },
  pix: { percent: 1.19, fixed: 0 },
  /** Card plus 0.7% of Stripe Billing, which charges the month by itself. */
  club: { percent: 4.69, fixed: 0.39 },
} as const;
export type Payment = keyof typeof STRIPE_FEES;
export const PIX_DISCOUNT = 10;

/**
 * Correios PAC from Andradina for 1, 2 and 3 packs of 250 g, quoted at the store itself on 25/12/2026.
 * "near" is São Paulo city (3 packs estimated: the store answers "free" there); "far" is Rio, Curitiba and Belo Horizonte, the same price.
 */
export const SHIPPING = { near: [15.64, 18.71, 21.78], far: [22.2, 26, 29.72] } as const;
export type Distance = keyof typeof SHIPPING;

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function checkInputs(inputs: PricingInputs): string | null {
  if (Object.values(inputs).some((value) => !Number.isFinite(value) || value < 0)) return "Use números a partir de zero.";
  if (inputs.greenBag < 300 || inputs.greenBag > 20_000) return "A saca de 60 kg precisa ficar entre R$ 300 e R$ 20.000.";
  if (inputs.roastLoss >= 40) return "A perda na torra precisa ser menor que 40%.";
  if (inputs.tax >= 40) return "O imposto precisa ser menor que 40%.";
  return null;
}

/**
 * Coffee and pack of one unit, ready to leave the roastery.
 * @example packCost(250, DEFAULT_INPUTS) // 17.75
 */
export function packCost(grams: number, { greenBag, roastLoss, pack }: PricingInputs): number {
  return round((greenBag / GREEN_BAG_KG / (1 - roastLoss / 100)) * (grams / 1000) + pack);
}

export interface Sale {
  /** Price of the goods before the Pix discount. */
  price: number;
  /** Cost of the coffees and packs. */
  goods: number;
  payment: Payment;
  /** What the carrier charges for this delivery. */
  shipping: number;
  /** True when the customer pays the shipping on top of the price. */
  shippingOnTop: boolean;
}

export interface Result {
  charged: number;
  goods: number;
  box: number;
  shipping: number;
  fee: number;
  tax: number;
  /** What is left to pay gas, people, rent and the owner. */
  left: number;
  /** `left` over what the coffee was sold for, without the shipping the customer paid. */
  margin: number;
}

/** WHY fee and tax over the shipping too: Stripe and the tax look at everything the customer paid. */
export function saleResult({ price, goods, payment, shipping, shippingOnTop }: Sale, { box, tax }: PricingInputs): Result {
  const sold = payment === "pix" ? round(price * (1 - PIX_DISCOUNT / 100)) : price;
  const charged = round(sold + (shippingOnTop ? shipping : 0));
  const fee = round((charged * STRIPE_FEES[payment].percent) / 100 + STRIPE_FEES[payment].fixed);
  const taxes = round((charged * tax) / 100);
  const left = round(charged - goods - box - shipping - fee - taxes);
  return { charged, goods, box, shipping, fee, tax: taxes, left, margin: sold > 0 ? round((left / sold) * 100) : 0 };
}

/** The price ends in ,90, as every coffee of the store, and never below what was asked. */
const endIn90 = (value: number) => { const whole = Math.floor(value); return round(value <= whole + 0.9 ? whole + 0.9 : whole + 1.9); };

/** Price that leaves `margin` percent of the sale; null when fee, tax and margin leave nothing to charge. */
export function priceFor(margin: number, sale: Omit<Sale, "price">, inputs: PricingInputs): number | null {
  const fee = STRIPE_FEES[sale.payment];
  const taken = (fee.percent + inputs.tax) / 100;
  const keep = (sale.payment === "pix" ? 1 - PIX_DISCOUNT / 100 : 1) * (1 - taken - margin / 100);
  if (keep <= 0.05) return null;
  // On top, the customer pays the shipping, but fee and tax bite it too.
  const shipping = sale.shippingOnTop ? sale.shipping * taken : sale.shipping;
  return endIn90((sale.goods + inputs.box + shipping + fee.fixed) / keep);
}

export interface PricedProduct { nome: string; price: number; grams: number }
export interface PricedPlan { nome: string; price: number; packs: number }

export interface PricingLine {
  nome: string;
  price: number;
  /** Coffee and pack. */
  goods: number;
  /** Left with the shipping of São Paulo city and with the one of the capitals of other states. */
  near: Result;
  far: Result;
}

/** Shipping of `grams`, from the quotes of 1, 2 and 3 packs of 250 g. */
export function shippingFor(grams: number, distance: Distance): number {
  return SHIPPING[distance][Math.min(2, Math.max(0, Math.ceil(grams / 250) - 1))];
}

/** Every coffee sold loose on the card, and every plan of the club, each at its price of today. */
export function pricingTable(products: readonly PricedProduct[], plans: readonly PricedPlan[], inputs: PricingInputs) {
  const loose: PricingLine[] = products.map(({ nome, price, grams }) => {
    const goods = packCost(grams, inputs);
    const at = (distance: Distance) => saleResult({ price, goods, payment: "card", shipping: shippingFor(grams, distance), shippingOnTop: true }, inputs);
    return { nome, price, goods, near: at("near"), far: at("far") };
  });
  const club: PricingLine[] = plans.map(({ nome, price, packs }) => {
    const goods = round(packs * packCost(250, inputs));
    const at = (distance: Distance) => saleResult({ price, goods, payment: "club", shipping: shippingFor(packs * 250, distance), shippingOnTop: false }, inputs);
    return { nome, price, goods, near: at("near"), far: at("far") };
  });
  return { loose, club };
}
