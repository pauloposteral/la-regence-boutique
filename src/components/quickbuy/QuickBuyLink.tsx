import type { ComponentProps, MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useQuickBuy } from "@/hooks/useQuickBuy";
import { takeOff } from "@/lib/flight";
import type { Grind } from "@/lib/grind";

interface QuickBuyLinkProps extends Omit<ComponentProps<typeof Link>, "to" | "onClick"> {
  slug: string;
  grind?: Grind;
}

/** One touch opens the purchase. It is still the link of the coffee: for a new tab, for Google and without JavaScript. */
const QuickBuyLink = ({ slug, grind, ...props }: QuickBuyLinkProps) => {
  const quickBuy = useQuickBuy();
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    takeOff(event.currentTarget.closest("article") ?? event.currentTarget);
    quickBuy.open({ slug, grind });
  };
  return <Link to={`/cafe/${slug}${grind ? `?moagem=${grind}` : ""}`} aria-haspopup="dialog" onClick={open} {...props} />;
};

export default QuickBuyLink;
