import { choiceRow } from "@/lib/choice";
import { formatBRL } from "@/lib/money";
import type { PackOffer } from "@/lib/packOffers";

const REASON: Record<NonNullable<PackOffer["freeIn"]> | "none", string> = {
  none: "mais o frete",
  saoPaulo: "frete grátis em SP",
  brazil: "frete grátis no Brasil",
};

/** How many packs, with the quantities that free the shipping already found for the customer. */
const PackPicker = ({ offers, quantity, onChange, className = "mt-6 lg:mt-8" }: { offers: PackOffer[]; quantity: number; onChange: (packs: number) => void; className?: string }) => (
  <fieldset className={className}>
    <legend className="font-body text-base font-semibold text-brown-dark">Quantos pacotes?</legend>
    <div className="mt-2.5 grid gap-2 min-[360px]:auto-cols-fr min-[360px]:grid-flow-col">
      {offers.map((offer) => (
        <label key={offer.packs} className={choiceRow(offer.packs === quantity, "flex flex-col p-3 leading-snug sm:p-4")}>
          <input type="radio" name="pacotes" checked={offer.packs === quantity} onChange={() => onChange(offer.packs)} className="sr-only" />
          <span className="text-[15px] font-semibold text-brown-dark sm:text-base">{offer.packs === 1 ? "1 pacote" : `${offer.packs} pacotes`}</span>
          <span className="text-[15px] tabular-nums text-brown">{formatBRL(offer.total)}</span>
          <span className={offer.freeIn ? "text-sm font-medium text-gold-ink" : "text-sm text-muted-foreground"}>{REASON[offer.freeIn ?? "none"]}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export default PackPicker;
