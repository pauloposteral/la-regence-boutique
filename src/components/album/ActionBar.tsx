import type { ReactNode } from "react";
import RollingText from "@/components/motion/RollingText";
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
 * phone (`Layout` with `actionBar`), so nothing floats over it; the Tião stays within reach at its left, except
 * on the narrowest phones, where the price needs the whole line and he is in the menu.
 */
const ActionBar = ({ value, detail, children }: ActionBarProps) => (
  <div data-bar className="on-dark fixed inset-x-0 bottom-0 z-40 rounded-t-[1.75rem] bg-plum pb-safe shadow-[0_-10px_30px_-12px_hsl(var(--scrim)/0.7)] ring-1 ring-white/10 lg:hidden">
    <div className="flex h-[4.25rem] items-center gap-3 px-4">
      <button type="button" onClick={openTiao} aria-label="Perguntar ao Tião" className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-marigold max-[359px]:hidden">
        <TiaoPose pose="rosto" size={44} className="h-full w-full object-cover" />
      </button>
      <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
        <RollingText value={value} className="type-name block tabular-nums text-label max-[359px]:text-xl" />
        <span className="mt-0.5 line-clamp-2 block font-body text-sm leading-[1.15] text-cream-300">{detail}</span>
      </p>
      {children}
    </div>
  </div>
);

export default ActionBar;
