import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Pause, Play } from "lucide-react";
import OfferTiles from "@/components/home/OfferTiles";
import BeanFall, { type BeanFallHandle } from "@/components/motion/BeanFall";
import { HERO_FILM } from "@/lib/heroFilm";
import { calm } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ON_COMPUTER = "(min-width: 1024px)";
const PLACE = "absolute inset-0 -z-20 h-full w-full object-cover object-[50%_38%] lg:object-center";
/** After the packs stood up. */
const FIRST_BEANS_MS = 1100;

/** The film only comes when it helps: never on data saving, on a 2G signal or for who asked for less motion. */
function filmForThisScreen(): string | null {
  if (typeof window.matchMedia !== "function" || calm()) return null;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return null;
  return HERO_FILM[window.matchMedia(ON_COMPUTER).matches ? "computer" : "phone"].film;
}

/**
 * The opening of the store: the roast, filmed, and everything on sale at the foot of it.
 * No words over it (Paulo, 26/12/2026: "o vídeo já é lindo"). Touching the film drops coffee beans, which bounce on the tiles.
 */
const HeroFilm = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const beans = useRef<BeanFallHandle>(null);

  // WHY after everything else: the first frame paints from the photo, and on a phone signal the film would take the place of the crest and the packs.
  useEffect(() => {
    const start = () => setSrc(filmForThisScreen());
    if (document.readyState === "complete") { start(); return; }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => beans.current?.drop(14), FIRST_BEANS_MS);
    return () => clearTimeout(timer);
  }, []);

  const play = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a, button")) return;
    const box = event.currentTarget.getBoundingClientRect();
    beans.current?.drop(9, { x: event.clientX - box.left, y: event.clientY - box.top });
  };

  const toggle = () => {
    const player = video.current;
    if (!player) return;
    if (player.paused) { void player.play().catch(() => setPaused(true)); setPaused(false); }
    else { player.pause(); setPaused(true); }
  };

  return (
    <section onClick={play} className="relative isolate flex min-h-0 flex-1 items-end overflow-hidden bg-brown-deep lg:h-[calc(100svh-var(--header)-4rem)] lg:flex-none lg:min-h-[36rem] lg:items-end">
      <picture>
        <source media={ON_COMPUTER} srcSet={HERO_FILM.computer.photo} />
        <img src={HERO_FILM.phone.photo} alt="" fetchPriority="high" decoding="async" className={PLACE} />
      </picture>
      {src && (
        <video
          ref={video} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setVisible(true)} onError={() => setSrc(null)}
          className={cn(PLACE, "transition-opacity duration-700", visible ? "opacity-100" : "opacity-0")}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,hsl(var(--scrim)/0.86)_6%,hsl(var(--scrim)/0.45)_30%,transparent_52%)]" />

      <div className="mx-auto w-full max-w-[90rem] pb-4 text-cream-100 low:pb-9 lg:px-[4.5vw] lg:pb-[clamp(1.75rem,5svh,3.5rem)]">
        <h1 className="sr-only">La Regence, café especial torrado em Andradina</h1>
        <OfferTiles className="h-[clamp(8.5rem,26svh,15rem)] px-5 lg:h-[clamp(13.5rem,34svh,22rem)] lg:w-max lg:px-0" />
      </div>
      <BeanFall ref={beans} />

      {src && visible && (
        <button type="button" onClick={toggle} aria-label={paused ? "Continuar o vídeo" : "Pausar o vídeo"} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-brown-deep/50 text-white backdrop-blur-sm transition-colors hover:bg-brown-deep/80 lg:right-[4.5vw] lg:top-6">
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </section>
  );
};

export default HeroFilm;
