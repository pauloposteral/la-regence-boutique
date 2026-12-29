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

const link = "inline-flex min-h-11 items-center underline underline-offset-4";

/** First step: how the customer brews and how many packs. */
const ChooseStep = ({ choice, slug, onNext, onAddToCart }: ChooseStepProps) => {
  const { grinds, grind, setGrind, offers, quantity, setQuantity, stock, unitPrice } = choice;
  return (
    <StepFrame
      onSubmit={onNext}
      footer={
        <div data-keep="beside" className="flex items-center gap-3">
          <QuantityStepper quantity={quantity} stock={stock} onChange={setQuantity} />
          <Button type="submit" size="lg" className="flex-1 px-4 text-[17px]"><span className="sr-only min-[360px]:not-sr-only">Comprar</span> <span className="tabular-nums">{formatBRL(unitPrice * quantity)}</span> <ArrowRight /></Button>
        </div>
      }
    >
      <div data-keep="beside">
        {grind && <GrindPicker grinds={grinds} grind={grind} onChange={setGrind} />}
        {offers.length > 1 && <PackPicker offers={offers} quantity={quantity} onChange={setQuantity} className="mt-3 lg:mt-6" />}
        <p className="mt-1.5 flex justify-between gap-x-6 font-body text-[15px] font-semibold text-gold-ink lg:mt-4">
          <button type="button" onClick={onAddToCart} className={link}>Pôr no carrinho</button>
          <Link to={`/cafe/${slug}`} className={link}>Conhecer este café</Link>
        </p>
      </div>
    </StepFrame>
  );
};

export default ChooseStep;
