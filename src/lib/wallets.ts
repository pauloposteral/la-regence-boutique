interface ApplePay { canMakePayments?: () => boolean }

/**
 * The wallet this phone or computer pays with, to be named on the button. The payment page only shows the button of
 * the wallet that exists here, so naming both would promise one that does not appear.
 */
export function walletOfThisDevice(): "Apple Pay" | "Google Pay" | null {
  try {
    if ((window as Window & { ApplePaySession?: ApplePay }).ApplePaySession?.canMakePayments?.()) return "Apple Pay";
  } catch (error: unknown) {
    console.warn("[pagamento] Apple Pay não consultado", error);
  }
  return "PaymentRequest" in window && /Chrome\/\d/.test(navigator.userAgent) ? "Google Pay" : null;
}
