import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import BrewPanel from "./BrewPanel";
import ClubPanel from "./ClubPanel";
import HousePanel from "./HousePanel";
import TiaoPanel from "./TiaoPanel";

const PANELS: { id: string; label: string; content: ReactNode; place: string }[] = [
  { id: "clube", label: "Clube", content: <ClubPanel />, place: "lg:col-span-7" },
  { id: "preparo", label: "Preparo", content: <BrewPanel />, place: "lg:order-3 lg:col-span-8" },
  { id: "casa", label: "A casa", content: <HousePanel />, place: "lg:order-2 lg:col-span-5" },
  { id: "ajuda", label: "Tião", content: <TiaoPanel />, place: "lg:order-4 lg:col-span-4" },
];

/**
 * The rest of the store in one screen. On the phone the panels sit side by side, moved by the thumb or by their names;
 * on the computer all four are in view at once.
 */
const HomePanels = () => {
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  const goTo = (index: number) => {
    const list = track.current;
    const panel = list?.children[index] as HTMLElement | undefined;
    if (!list || !panel) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: panel.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: still ? "auto" : "smooth" });
  };

  const follow = () => {
    const list = track.current;
    if (!list) return;
    const [first, second] = list.children as unknown as HTMLElement[];
    const step = second.offsetLeft - first.offsetLeft;
    if (step > 0) setCurrent(Math.min(PANELS.length - 1, Math.max(0, Math.round(list.scrollLeft / step))));
  };

  return (
    <section aria-label="Conheça a loja" className="bg-background pb-4 pt-2 lg:py-8">
      <div role="group" aria-label="Escolha o assunto" className="flex justify-between px-5 pb-2 pt-1 lg:hidden">
        {PANELS.map((panel, index) => (
          <button key={panel.id} type="button" aria-pressed={index === current} onClick={() => goTo(index)} className={cn("type-name min-h-12 border-b-[3px] transition-colors", index === current ? "border-marigold text-plum" : "border-transparent text-plum/70")}>
            {panel.label}
          </button>
        ))}
      </div>
      <ul
        ref={track} onScroll={follow}
        className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 [scrollbar-width:none] lg:mx-auto lg:grid lg:max-w-[90rem] lg:auto-rows-[minmax(25rem,1fr)] lg:grid-cols-12 lg:gap-4 lg:overflow-visible lg:px-[4.5vw] [&::-webkit-scrollbar]:hidden"
      >
        {PANELS.map((panel) => (
          <li key={panel.id} id={panel.id} className={cn("h-[min(34rem,calc(100svh-var(--header)-var(--bottom-nav)-5.75rem))] min-h-[29.5rem] w-full shrink-0 snap-start lg:h-auto lg:w-auto", panel.place)}>{panel.content}</li>
        ))}
      </ul>
    </section>
  );
};

export default HomePanels;
