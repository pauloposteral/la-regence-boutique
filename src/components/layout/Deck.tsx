import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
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
  /** The list on the computer: a grid, a stack. One panel under the other when the page does not say. */
  computer?: string;
  /** Keeps the names and one panel at a time on the computer too, for a page that has a photo beside it. */
  everywhere?: boolean;
  /** Tells the page which panel is in view. */
  onPanel?: (id: string) => void;
}

const calm = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One screen with several subjects. On the phone nothing scrolls down: the panels sit side by side, moved by the thumb or by
 * their names. On the computer the same panels are in view together, in the place each page gives them.
 * WHY one tree for both: every word stays in the page for search engines and for who reads by voice.
 * WHY `relative` on the panels: a text for screen readers is `absolute`, and without it it would escape the panel and widen the page.
 */
const Deck = ({ label, panels, tone = "page", className, computer, everywhere = false, onPanel }: DeckProps) => {
  const track = useRef<HTMLUListElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const { hash, key } = useLocation();
  const opened = useRef(false);

  const goTo = (index: number, how: ScrollBehavior = calm() ? "auto" : "smooth") => {
    const list = track.current;
    if (list) list.scrollTo?.({ left: index * list.clientWidth, behavior: how });
  };

  // Every panel has its own address: a link can open the store on any of them.
  useEffect(() => {
    const index = panels.findIndex((panel) => panel.id === hash.slice(1));
    if (index >= 0) goTo(index, opened.current ? undefined : "auto");
    opened.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- WHY: only the address moves the deck; the panels are remade at every render.
  }, [hash, key]);

  const follow = () => {
    const list = track.current;
    if (!list || list.clientWidth === 0 || list.scrollWidth <= list.clientWidth) return;
    const index = Math.min(panels.length - 1, Math.max(0, Math.round(list.scrollLeft / list.clientWidth)));
    if (index === current) return;
    setCurrent(index);
    onPanel?.(panels[index].id);
    // WHY replaceState and not the router: the address changes for who shares or comes back, without redrawing the page at each swipe.
    window.history.replaceState(window.history.state, "", index === 0 ? window.location.pathname + window.location.search : `#${panels[index].id}`);
  };

  // The chosen name is always in sight, even when the names do not fit in the row.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[current] as HTMLElement | undefined;
    if (row && tab && row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  }, [current]);

  // On a very low screen a panel scrolls inside: the arrows of the keyboard only reach it when it can take the focus.
  useEffect(() => {
    const list = track.current;
    if (!list || typeof ResizeObserver !== "function") return;
    const measure = () => {
      for (const panel of list.children) {
        if (panel.scrollHeight > panel.clientHeight + 1 && getComputedStyle(panel).overflowY === "auto") panel.setAttribute("tabindex", "0");
        else panel.removeAttribute("tabindex");
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const panel of list.children) if (panel.firstElementChild) observer.observe(panel.firstElementChild);
    return () => observer.disconnect();
  }, [panels.length]);

  const plum = tone === "plum";
  return (
    <section aria-label={label} className={cn("flex min-h-0 flex-1 flex-col", !everywhere && "lg:block", className)}>
      <div ref={tabs} role="group" aria-label={label} className={cn("flex shrink-0 justify-between gap-x-3 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", everywhere ? "lg:justify-start lg:gap-x-8 lg:px-[4.5vw] lg:pt-5" : "lg:hidden", plum ? "on-dark bg-plum" : "border-b border-cream-500")}>
        {panels.map((panel, index) => (
          <button key={panel.id} type="button" aria-pressed={index === current} onClick={() => goTo(index)}
            className={cn("type-tab min-h-11 shrink-0 touch-manipulation lg:!text-2xl border-b-[3px] transition-colors", index === current ? cn("border-marigold", plum ? "text-white" : "text-plum") : cn("border-transparent", plum ? "text-label/80" : "text-plum/70"))}>
            {panel.label}
          </button>
        ))}
      </div>
      <ul ref={track} data-track data-deck onScroll={follow} className={cn("relative flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", !everywhere && cn("lg:overflow-visible", computer ?? "lg:block"))}>
        {panels.map((panel) => (
          <li key={panel.id} id={panel.id} className={cn("relative h-full w-full min-w-0 shrink-0 snap-start overflow-y-auto overflow-x-hidden overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", !everywhere && "lg:h-auto lg:w-auto lg:overflow-visible", panel.place)}>
            {panel.content}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Deck;
