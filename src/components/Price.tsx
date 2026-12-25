import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

/** A price in the display letter: the number speaks, the currency stands beside it, small and raised. */
const Price = ({ value, className }: { value: number; className?: string }) => {
  const text = formatBRL(value);
  const [currency, amount] = text.split(/\s/);
  // A wrong price comes as a sentence, which has no currency to raise.
  if (currency !== "R$") return <span className={className}>{text}</span>;
  return (
    <span className={cn("whitespace-nowrap font-display tabular-nums", className)}>
      <span className="align-[0.42em] font-body text-[0.5em] font-semibold tracking-normal">{currency}</span>{" "}{amount}
    </span>
  );
};

export default Price;
