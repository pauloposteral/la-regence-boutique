import type { ReactNode } from "react";
import { keepNumbers } from "@/lib/article";
import { cn } from "@/lib/utils";

interface LabelTableProps {
  /** What the table answers. Printed at the top of the label, or only read aloud when the page has just said it. */
  caption: string;
  captionHidden?: boolean | "phone";
  head?: readonly ReactNode[];
  rows: readonly (readonly ReactNode[])[];
  /** Column that deserves the eye, counted from zero. */
  strong?: number;
  note?: ReactNode;
  className?: string;
}

const written = (value: ReactNode) => (typeof value === "string" ? keepNumbers(value) : value);
const cell = "border-plum/25 px-2.5 py-2 align-top leading-snug first:pl-0 mid:py-1.5 low:py-1 lg:px-5 lg:py-3.5";
/** The last column goes to the edge of the rules, except when it has a ground of its own. */
const edge = (isStrong: boolean) => (isStrong ? "" : "last:pr-0");

/**
 * Every table of the store, drawn as the paper label of the LR Caramelo pack: stamped edges, thin rules, dark ink.
 * It is a real table, so a screen reader and a search engine read the rows and the columns.
 */
const LabelTable = ({ caption, captionHidden = false, head, rows, strong, note, className }: LabelTableProps) => (
  <div className={cn("stamp-paper bg-label px-4 pb-5 pt-4 text-plum low:pb-3.5 low:pt-3 lg:px-8 lg:pb-9 lg:pt-8", className)}>
    <table className="w-full border-collapse text-left font-body text-[0.9375rem] low:text-sm lg:text-lg">
      <caption className={cn("pb-3 low:pb-1.5 text-left type-sub text-plum lg:pb-5", captionHidden === true && "sr-only", captionHidden === "phone" && "max-lg:sr-only")}>{caption}</caption>
      {head && (
        <thead>
          <tr className="border-y border-plum/60">
            {head.map((name, index) => (
              <th key={index} scope="col" className={cn(cell, edge(index === strong), "border-l font-semibold first:border-l-0", index === strong && "bg-white/35")}>{name || <span className="sr-only">Assunto</span>}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody className={cn(!head && "border-t border-plum/60")}>
        {rows.map((row, index) => (
          <tr key={index} className="arrives border-b border-plum/25 last:border-plum/60">
            {row.map((value, column) => column === 0
              ? <th key={column} scope="row" className={cn(cell, row.length > 3 ? "w-[25%]" : "w-[30%]", "font-semibold")}>{written(value)}</th>
              : <td key={column} className={cn(cell, edge(column === strong), "border-l tabular-nums", column === strong && "bg-white/35 font-medium")}>{written(value)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
    {note && <p className="mt-3 font-body text-[0.9375rem] leading-snug text-plum lg:text-base">{note}</p>}
  </div>
);

export default LabelTable;
