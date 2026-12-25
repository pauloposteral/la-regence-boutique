import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import OfferTiles from "@/components/home/OfferTiles";
import { HERO_FILM } from "@/lib/heroFilm";

const ON_COMPUTER = "(min-width: 1024px)";

/** The film only comes when it helps: never on data saving, on a 2G signal or for who asked for less motion. */
function filmForThisScreen(): string | null {
  if (typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return null;
  return HERO_FILM[window.matchMedia(ON_COMPUTER).matches ? "computer" : "phone"].film;
}

/** The opening of the store: the roast, filmed, and everything on sale at the foot of it. */
const HeroFilm = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  // WHY after mount: the first frame paints from the photo; the film is an extra and must not delay it.
  useEffect(() => setSrc(filmForThisScreen()), []);

  const toggle = () => {
    const player = video.current;
    if (!player) return;
    if (player.paused) { void player.play().catch(() => setPaused(true)); setPaused(false); }
    else { player.pause(); setPaused(true); }
  };

  return (
    <section className="relative isolate flex h-[calc(100svh-var(--header)-var(--bottom-nav)-3.25rem)] min-h-[30rem] items-end overflow-hidden bg-brown-deep lg:h-[calc(100svh-var(--header)-4rem)] lg:min-h-[36rem] lg:items-end">
      <picture>
        <source media={ON_COMPUTER} srcSet={HERO_FILM.computer.photo} />
        <img src={HERO_FILM.phone.photo} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      </picture>
      {src && (
        <video
          ref={video} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setVisible(true)} onError={() => setSrc(null)}
          className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,hsl(var(--scrim)/0.96)_18%,hsl(var(--scrim)/0.72)_58%,hsl(var(--scrim)/0.08)_84%)] lg:bg-[linear-gradient(to_top,hsl(var(--scrim)/0.92),hsl(var(--scrim)/0.45)_45%,hsl(var(--scrim)/0.1)_80%)]" />

      <div className="mx-auto w-full max-w-[90rem] pb-4 text-cream-100 lg:flex lg:items-end lg:justify-between lg:gap-[4vw] lg:px-[4.5vw] lg:pb-12">
        <div className="min-w-0 px-5 lg:px-0">
          <h1 className="beans font-display text-[clamp(2.75rem,14.6vw,4.5rem)] leading-[0.92] text-white lg:text-[clamp(3.4rem,calc(10.5vw-3.3rem),6.2rem)]">
            Cada xícara, <em className="block text-gold-light">uma experiência</em>
          </h1>
          <p className="mt-2.5 font-body text-[17px] leading-snug text-cream-200 lg:mt-6 lg:text-2xl">Torrado em Andradina, moído do seu jeito.</p>
        </div>
        <OfferTiles className="mt-4 h-[12.5rem] px-5 lg:mt-0 lg:h-[19rem] lg:shrink-0 lg:px-0" />
      </div>

      {src && visible && (
        <button type="button" onClick={toggle} aria-label={paused ? "Continuar o vídeo" : "Pausar o vídeo"} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-brown-deep/50 text-white backdrop-blur-sm transition-colors hover:bg-brown-deep/80 lg:right-[4.5vw] lg:top-6">
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </section>
  );
};

export default HeroFilm;
