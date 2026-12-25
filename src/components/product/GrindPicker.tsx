import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { choicePill, choiceRow } from "@/lib/choice";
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
  /** Every piece in one row, instead of pills that break into several. */
  row?: boolean;
  className?: string;
}

const nameOf = (grind: Grind) => (grind === "graos" ? "Em grãos, para moer em casa" : `${GRIND_FOR[grind]}, moagem ${GRIND_LABELS[grind]}`);

const GrindPicker = ({ grinds, grind, onChange, row = false, className = "mt-6 lg:mt-8" }: GrindPickerProps) => (
  <fieldset className={className}>
    <legend className="font-body text-base font-semibold text-brown-dark">Como você prepara?</legend>
    <div className={row ? "mt-2.5 grid auto-cols-fr grid-flow-col gap-1.5" : "mt-2.5 flex flex-wrap gap-2"}>
      {grinds.map((item) => (
        <label key={item} className={row ? choiceRow(item === grind, "relative flex min-w-0 flex-col items-center gap-1 px-0.5 pb-2 pt-1.5 text-center text-[0.72rem] font-medium leading-tight text-brown-dark min-[360px]:text-sm lg:text-base") : choicePill(item === grind, "gap-2 py-1 pl-2")}>
          <input type="radio" name="moagem" value={item} aria-label={nameOf(item)} checked={item === grind} onChange={() => onChange(item)} className="sr-only" />
          <StoreIcon name={GRIND_ICONS[item]} className={row ? "h-11 w-11 min-[360px]:h-12 min-[360px]:w-12 lg:h-16 lg:w-16" : "h-9 w-9"} /> {row ? GRIND_SHORT[item] : GRIND_FOR[item]}
        </label>
      ))}
    </div>
    <p className="mt-2.5 font-body text-[15px] text-muted-foreground">{grind === "graos" ? "Vai inteiro, para você moer na hora." : `A gente mói para você: moagem ${GRIND_LABELS[grind].toLowerCase()}.`}</p>
  </fieldset>
);

export default GrindPicker;
