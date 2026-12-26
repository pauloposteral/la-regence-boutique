import { choiceRow } from "@/lib/choice";
import { formatBRL } from "@/lib/money";
import type { PackOffer } from "@/lib/packOffers";
import { cn } from "@/lib/utils";

const REASON: Record<NonNullable<PackOffer["freeIn"]> | "none", string> = {
  none: "mais o frete",
  saoPaulo: "frete grátis SP",
  brazil: "frete grátis",
};

/** How many packs, with the quantities that free the shipping already found for the customer. */
const PackPicker = ({ offers, quantity, onChange, className }: { offers: PackOffer[]; quantity: number; onChange: (packs: number) => void; className?: string }) => (
  <fieldset className={className}>
    <legend className="font-body text-base font-semibold text-brown-dark low:sr-only">Quantos pacotes?</legend>
    <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1.5 lg:mt-2.5 lg:gap-2">
      {offers.map((offer) => (
        <label key={offer.packs} className={choiceRow(offer.packs === quantity, "flex flex-col px-2.5 py-2 leading-tight low:py-1 sm:p-4 sm:leading-snug")}>
          <input type="radio" name="pacotes" checked={offer.packs === quantity} onChange={() => onChange(offer.packs)} className="sr-only" />
          <span className="text-[15px] font-semibold text-brown-dark sm:text-base">{offer.packs === 1 ? "1 pacote" : `${offer.packs} pacotes`}</span>
          <span className="text-[15px] tabular-nums text-brown">{formatBRL(offer.total)}</span>
          <span className={cn("text-[0.8125rem] sm:text-sm", offer.freeIn ? "font-medium text-gold-ink" : "text-muted-foreground")}>{REASON[offer.freeIn ?? "none"]}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export default PackPicker;
