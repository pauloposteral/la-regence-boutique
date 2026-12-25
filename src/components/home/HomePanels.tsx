import { useRef, useState, type ReactNode } from "react";
import StoreIcon from "@/components/StoreIcon";
import TiaoPose from "@/components/tiao/TiaoPose";
import { cn } from "@/lib/utils";
import BrewPanel from "./BrewPanel";
import ClubPanel from "./ClubPanel";
import HousePanel from "./HousePanel";
import TiaoPanel from "./TiaoPanel";

const PANELS: { id: string; label: string; icon: ReactNode; content: ReactNode; place: string }[] = [
  { id: "clube", label: "Clube", icon: <StoreIcon name="todo-mes" className="h-11 w-11" />, content: <ClubPanel />, place: "lg:col-span-7" },
  { id: "preparo", label: "Preparo", icon: <StoreIcon name="coador" className="h-11 w-11" />, content: <BrewPanel />, place: "lg:order-3 lg:col-span-8" },
  { id: "casa", label: "A casa", icon: <StoreIcon name="torrador" className="h-11 w-11" />, content: <HousePanel />, place: "lg:order-2 lg:col-span-5" },
  { id: "ajuda", label: "Tião", icon: <span className="block h-11 w-11 overflow-hidden rounded-full bg-brown-deep"><TiaoPose pose="rosto" size={44} className="h-full w-full object-cover" /></span>, content: <TiaoPanel />, place: "lg:order-4 lg:col-span-4" },
];

/**
 * The rest of the store in one screen. On the phone the panels sit side by side, moved by the thumb or by the icons;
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
      <div role="group" aria-label="Escolha o assunto" className="grid grid-cols-4 px-3 lg:hidden">
        {PANELS.map((panel, index) => (
          <button key={panel.id} type="button" aria-pressed={index === current} onClick={() => goTo(index)} className={cn("flex min-h-[4.5rem] flex-col items-center justify-center gap-0.5 font-body text-[0.9375rem]", index === current ? "font-semibold text-brown-dark" : "text-brown")}>
            <span className={cn("transition-opacity", index !== current && "opacity-60")}>{panel.icon}</span> {panel.label}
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
