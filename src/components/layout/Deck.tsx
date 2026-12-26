import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DeckPanel {
  id: string;
  /** One word, two at most: it is the name of the tab. */
  label: string;
  content: ReactNode;
  /** Place of the panel on the computer, where there are no tabs and everything is in view. */
  place?: string;
}

interface DeckProps {
  /** What the tabs choose, for who listens to the page. */
  label: string;
  panels: readonly DeckPanel[];
  /** Ground of the tabs: the plum of the header, or the page. */
  tone?: "plum" | "page";
  className?: string;
  /** The list on the computer: a grid, a stack. */
  computer?: string;
}

const calm = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One screen with several subjects. On the phone nothing scrolls down: the panels sit side by side, moved by the thumb or by
 * their names. On the computer the same panels are in view together, in the place each page gives them.
 * WHY one tree for both: every word stays in the page for search engines and for who reads by voice.
 */
const Deck = ({ label, panels, tone = "page", className, computer }: DeckProps) => {
  const track = useRef<HTMLUListElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const goTo = (index: number) => {
    const list = track.current;
    if (list) list.scrollTo({ left: index * list.clientWidth, behavior: calm() ? "auto" : "smooth" });
  };

  const follow = () => {
    const list = track.current;
    if (list && list.clientWidth > 0) setCurrent(Math.min(panels.length - 1, Math.max(0, Math.round(list.scrollLeft / list.clientWidth))));
  };

  // The chosen name is always in sight, even when the names do not fit in the row.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[current] as HTMLElement | undefined;
    if (row && tab && row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  }, [current]);

  const plum = tone === "plum";
  return (
    <section aria-label={label} className={cn("flex min-h-0 flex-1 flex-col lg:block", className)}>
      <div ref={tabs} role="group" aria-label={label} className={cn("flex shrink-0 justify-between gap-x-3 overflow-x-auto px-5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden", plum ? "on-dark bg-plum" : "border-b border-cream-500")}>
        {panels.map((panel, index) => (
          <button key={panel.id} type="button" aria-pressed={index === current} onClick={() => goTo(index)}
            className={cn("type-tab min-h-11 shrink-0 border-b-[3px] transition-colors", index === current ? cn("border-marigold", plum ? "text-white" : "text-plum") : cn("border-transparent", plum ? "text-label/80" : "text-plum/70"))}>
            {panel.label}
          </button>
        ))}
      </div>
      <ul ref={track} onScroll={follow} className={cn("flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:overflow-visible [&::-webkit-scrollbar]:hidden", computer)}>
        {panels.map((panel) => (
          <li key={panel.id} id={panel.id} className={cn("h-full w-full min-w-0 shrink-0 snap-start overflow-y-auto overflow-x-hidden overscroll-y-contain [scrollbar-width:none] lg:h-auto lg:w-auto lg:overflow-visible [&::-webkit-scrollbar]:hidden", panel.place)}>
            {panel.content}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Deck;
