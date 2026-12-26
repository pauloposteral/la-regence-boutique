import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { choicePiece } from "@/lib/choice";
import { GRIND_LABELS, type Grind } from "@/lib/grind";

/** The customer knows the coffee maker, not the grind: that is what each choice is called. */
const GRIND_FOR: Record<Grind, string> = {
  graos: "Em grãos", grossa: "Prensa francesa", media: "Coador ou V60", fina: "Espresso ou italiana", extra_fina: "Café turco",
};
/** One word each, for the row of pieces. */
const GRIND_SHORT: Record<Grind, string> = { graos: "Grãos", grossa: "Prensa", media: "Coador", fina: "Espresso", extra_fina: "Turco" };
const GRIND_ICONS: Record<Grind, StoreIconName> = { graos: "grao", grossa: "prensa", media: "coador", fina: "espresso", extra_fina: "moido" };

interface GrindPickerProps {
  grinds: readonly Grind[];
  grind: Grind;
  onChange: (grind: Grind) => void;
  className?: string;
}

const nameOf = (grind: Grind) => (grind === "graos" ? "Em grãos, para moer em casa" : `${GRIND_FOR[grind]}, moagem ${GRIND_LABELS[grind]}`);

/** The pieces of the kitchen in one row: touching the coffee maker chooses the grind. */
const GrindPicker = ({ grinds, grind, onChange, className }: GrindPickerProps) => (
  <fieldset className={className}>
    <legend className="font-body text-base font-semibold text-brown-dark">Como você prepara?</legend>
    <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1.5 lg:mt-2.5">
      {grinds.map((item) => (
        <label key={item} className={choicePiece(item === grind)}>
          <input type="radio" name="moagem" value={item} aria-label={nameOf(item)} checked={item === grind} onChange={() => onChange(item)} className="sr-only" />
          <StoreIcon name={GRIND_ICONS[item]} className="h-11 w-11 min-[360px]:h-12 min-[360px]:w-12 low:!h-8 low:!w-8 lg:h-16 lg:w-16" /> {GRIND_SHORT[item]}
        </label>
      ))}
    </div>
    <p className="mt-2 font-body text-[15px] text-muted-foreground max-lg:sr-only" aria-live="polite">{grind === "graos" ? "Vai inteiro, para você moer na hora." : `A gente mói para você: moagem ${GRIND_LABELS[grind].toLowerCase()}.`}</p>
  </fieldset>
);

export default GrindPicker;
