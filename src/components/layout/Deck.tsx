import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { calm } from "@/lib/motion";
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

/** The panel, or the first piece of it with a box: on the computer some panels are only a group of cards. */
const boxOf = (element: Element): Element => {
  let piece = element;
  while (piece.getClientRects().length === 0 && piece.firstElementChild) piece = piece.firstElementChild;
  return piece;
};

/**
 * One screen with several subjects. On the phone nothing scrolls down: the panels sit side by side, moved by the thumb or by
 * their names. On the computer the same panels are in view together, in the place each page gives them.
 * WHY one tree for both: every word stays in the page for search engines and for who reads by voice.
 * WHY `relative` on the panels: a text for screen readers is `absolute`, and without it it would escape the panel and widen the page.
 */
const Deck = ({ label, panels, tone = "page", className, computer, everywhere = false, onPanel }: DeckProps) => {
  const track = useRef<HTMLUListElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);

  const { hash, key } = useLocation();
  const opened = useRef(false);

  const goTo = (index: number, how: ScrollBehavior = calm() ? "auto" : "smooth") => {
    const list = track.current;
    if (list) list.scrollTo?.({ left: index * list.clientWidth, behavior: how });
  };

  // Every panel has its own address: a link can open the store on any of them, even one that only comes with the coffees.
  const asked = panels.findIndex((panel) => panel.id === hash.slice(1));
  useEffect(() => {
    if (asked < 0) return;
    goTo(asked, opened.current ? undefined : "auto");
    opened.current = true;
    // WHY the key: the same link pressed again brings the panel back after a swipe.
  }, [asked, key]);

  /** The gold mark is under the thumb: between two names it is between the two. */
  const slideMark = () => {
    const list = track.current;
    const row = tabs.current;
    if (!list || !row || !mark.current || list.clientWidth === 0) return;
    const names = row.querySelectorAll<HTMLElement>("button");
    const at = Math.min(names.length - 1, Math.max(0, list.scrollLeft / list.clientWidth));
    const from = names[Math.floor(at)];
    const to = names[Math.ceil(at)];
    if (!from || !to) return;
    const part = at - Math.floor(at);
    const left = from.offsetLeft + (to.offsetLeft - from.offsetLeft) * part;
    const width = from.offsetWidth + (to.offsetWidth - from.offsetWidth) * part;
    mark.current.style.transform = `translateX(${left}px) scaleX(${width / 100})`;
  };

  const follow = () => {
    slideMark();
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
    track.current?.children[current]?.setAttribute("data-seen", "");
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

  // The mark has to find its name again when the letter arrives or the phone turns.
  useEffect(() => {
    slideMark();
    const row = tabs.current;
    if (!row || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(slideMark);
    observer.observe(row);
    for (const name of row.querySelectorAll("button")) observer.observe(name);
    return () => observer.disconnect();
  }, [panels.length]);

  // Each panel enters once, when it is seen. Without this support nothing is hidden and nothing moves.
  useEffect(() => {
    const list = track.current;
    if (!list || typeof IntersectionObserver !== "function" || calm()) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.closest<HTMLElement>("[data-live] > li")?.setAttribute("data-seen", "");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });
    // WHY the box and not the title: what is still to be printed is clipped, and for the browser it is not in view.
    for (const panel of list.children) observer.observe(boxOf(panel));
    list.setAttribute("data-live", "");
    return () => observer.disconnect();
  }, [panels.length]);

  const plum = tone === "plum";
  return (
    <section aria-label={label} className={cn("flex min-h-0 flex-1 flex-col", !everywhere && "lg:block", className)}>
      <div ref={tabs} role="group" aria-label={label} className={cn("relative flex shrink-0 justify-between gap-x-3 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", everywhere ? "lg:justify-start lg:gap-x-8 lg:px-[4.5vw] lg:pt-5" : "lg:hidden", plum ? "on-dark bg-plum" : "border-b border-cream-500")}>
        {panels.map((panel, index) => (
          <button key={panel.id} type="button" aria-pressed={index === current} onClick={() => goTo(index)}
            className={cn("type-tab min-h-11 shrink-0 touch-manipulation lg:!text-2xl pb-[3px] transition-colors duration-300", index === current ? (plum ? "text-white" : "text-plum") : (plum ? "text-label/80" : "text-plum/70"))}>
            {panel.label}
          </button>
        ))}
        <span ref={mark} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-[100px] origin-left bg-marigold" />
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
