import type { ShippingOption } from "@/components/checkout/types";
import { formatShipBy, shipByDate } from "./businessDays";

/** The house takes up to three business days to roast, grind and hand the pack over: the rule the club already follows. */
export const DISPATCH_DAYS = 3;
const LONGEST_DELIVERY = 60;

/** The last day the pack should arrive, counting from today. Null when the carrier gave no usable time. */
export function arrivalText(option: Pick<ShippingOption, "delivery_range" | "delivery_time">, now: Date = new Date()): string | null {
  const days = option.delivery_range?.max ?? option.delivery_time ?? 0;
  if (!Number.isInteger(days) || days < 1 || days > LONGEST_DELIVERY) return null;
  return `Chega até ${formatShipBy(shipByDate(now, DISPATCH_DAYS + days))}`;
}
