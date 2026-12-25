import type { ReactNode } from "react";
import TiaoPose from "@/components/tiao/TiaoPose";
import { openTiao } from "@/components/tiao/tiaoDoor";

interface ActionBarProps {
  /** What the button charges, in one line. */
  value: string;
  detail: string;
  children: ReactNode;
}

/**
 * The price and the one action of the page, always under the thumb. It takes the place of the store menu on the
 * phone (`Layout` with `actionBar`), so nothing floats over it; the Tião stays within reach at its left.
 */
const ActionBar = ({ value, detail, children }: ActionBarProps) => (
  <div className="fixed inset-x-0 bottom-0 z-40 border-t border-cream-500 bg-background pb-safe lg:hidden">
    <div className="flex h-[4.25rem] items-center gap-3 px-4">
      <button type="button" onClick={openTiao} aria-label="Perguntar ao Tião" className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-gold bg-brown-deep">
        <TiaoPose pose="rosto" size={44} className="h-full w-full object-cover" />
      </button>
      <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
        <span className="block font-display text-xl tabular-nums text-brown-dark">{value}</span>
        <span className="block truncate font-body text-[13px] text-muted-foreground">{detail}</span>
      </p>
      {children}
    </div>
  </div>
);

export default ActionBar;
