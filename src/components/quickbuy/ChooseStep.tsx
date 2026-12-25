import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import GrindPicker from "@/components/product/GrindPicker";
import PackPicker from "@/components/product/PackPicker";
import QuantityStepper from "@/components/product/QuantityStepper";
import { Button } from "@/components/ui/button";
import type { ProductChoice } from "@/hooks/useProductChoice";
import { formatBRL } from "@/lib/money";
import StepFrame from "./StepFrame";

interface ChooseStepProps {
  choice: ProductChoice;
  slug: string;
  onNext: () => void;
  onAddToCart: () => void;
}

/** First step: how the customer brews and how many packs. */
const ChooseStep = ({ choice, slug, onNext, onAddToCart }: ChooseStepProps) => {
  const { grinds, grind, setGrind, offers, quantity, setQuantity, stock, unitPrice } = choice;
  return (
    <StepFrame
      onSubmit={onNext}
      footer={
        <div className="flex items-center gap-3">
          <QuantityStepper quantity={quantity} stock={stock} onChange={setQuantity} />
          <Button type="submit" size="lg" className="flex-1 px-4 text-[17px]"><span className="hidden min-[360px]:inline">Comprar</span> <span className="tabular-nums">{formatBRL(unitPrice * quantity)}</span> <ArrowRight /></Button>
        </div>
      }
    >
      {grind && <GrindPicker grinds={grinds} grind={grind} onChange={setGrind} row className="" />}
      {offers.length > 1 && <PackPicker offers={offers} quantity={quantity} onChange={setQuantity} className="mt-5" />}
      <p className="mt-3 flex flex-wrap gap-x-6 font-body text-[15px] font-semibold text-gold-ink">
        <button type="button" onClick={onAddToCart} className="min-h-11 underline underline-offset-4">Pôr no carrinho</button>
        <Link to={`/cafe/${slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Conhecer este café</Link>
      </p>
    </StepFrame>
  );
};

export default ChooseStep;
