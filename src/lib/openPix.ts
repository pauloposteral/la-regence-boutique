import type { PixInside } from "./checkoutPayment";

export interface OpenPix { payment: PixInside; orderId: string }

/** Less than this and the customer would not have the time to pay: another code is made. */
const TIME_TO_PAY = 120;

let kept: { purchase: string; pix: OpenPix } | null = null;

/**
 * The Pix already made for a purchase, only in the memory of this page. WHY: who goes back from the code and touches Pix again
 * must see the same code. A second order would leave two codes open for one coffee, and both could be paid.
 */
export function keepPix(purchase: string, pix: OpenPix): void { kept = { purchase, pix }; }

export function pixOf(purchase: string, now = Math.floor(Date.now() / 1000)): OpenPix | null {
  return kept && kept.purchase === purchase && kept.pix.payment.expiresAt - now > TIME_TO_PAY ? kept.pix : null;
}

/** Paid, expired or cancelled: the next purchase starts clean. */
export function forgetPix(): void { kept = null; }
