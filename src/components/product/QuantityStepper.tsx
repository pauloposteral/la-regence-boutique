import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

const QuantityStepper = ({ quantity, stock, onChange }: { quantity: number; stock: number; onChange: (quantity: number) => void }) => (
  <div className="flex shrink-0 items-center rounded-full border border-cream-600 bg-card">
    <Button type="button" variant="ghost" size="icon" aria-label="Diminuir quantidade" disabled={quantity <= 1} onClick={() => onChange(Math.max(1, quantity - 1))}><Minus /></Button>
    <span className="w-7 text-center font-body text-base tabular-nums" aria-live="polite">{quantity}</span>
    <Button type="button" variant="ghost" size="icon" aria-label="Aumentar quantidade" disabled={quantity >= stock} onClick={() => onChange(Math.min(stock, quantity + 1))}><Plus /></Button>
  </div>
);

export default QuantityStepper;
