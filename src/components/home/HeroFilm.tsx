import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import OfferTiles from "@/components/home/OfferTiles";
import { HERO_FILM } from "@/lib/heroFilm";
import { cn } from "@/lib/utils";

const ON_COMPUTER = "(min-width: 1024px)";
/** WHY higher and larger on the phone: the beans fall above the title, and the plate of the machine stays behind the crest of the header. */
const PLACE = "absolute inset-x-0 -top-[13%] -z-20 h-[113%] w-full object-cover lg:inset-0 lg:h-full";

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
        <img src={HERO_FILM.phone.photo} alt="" fetchPriority="high" decoding="async" className={PLACE} />
      </picture>
      {src && (
        <video
          ref={video} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setVisible(true)} onError={() => setSrc(null)}
          className={cn(PLACE, "transition-opacity duration-700", visible ? "opacity-100" : "opacity-0")}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,hsl(var(--scrim)/0.96)_24%,hsl(var(--scrim)/0.7)_44%,hsl(var(--scrim)/0.06)_66%)] lg:bg-[linear-gradient(to_right,hsl(var(--scrim)/0.94)_18%,hsl(var(--scrim)/0.55)_44%,transparent_62%),linear-gradient(to_top,hsl(var(--scrim)/0.7),transparent_30%)]" />

      <div className="mx-auto w-full max-w-[90rem] pb-4 text-cream-100 lg:px-[4.5vw] lg:pb-[clamp(1.75rem,5svh,3.5rem)]">
        <div className="min-w-0 px-5 lg:px-0">
          <h1 className="type-hero text-white">Respeita <em className="block not-italic text-marigold">o grão</em></h1>
          <p className="mt-1.5 max-w-[32ch] font-body text-[17px] leading-snug text-cream-200 lg:mt-2 lg:max-w-[36ch] lg:text-2xl">Café especial torrado em Andradina e moído do jeito que você prepara.</p>
        </div>
        <OfferTiles className="mt-4 h-[clamp(9.5rem,23svh,12rem)] px-5 lg:mt-6 lg:h-[clamp(11.5rem,28svh,17rem)] lg:w-max lg:px-0" />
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
