import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CLUB_FROM_PRICE } from "@/lib/clubPlans";
import { formatBRL } from "@/lib/money";
import { STORE } from "@/lib/storeInfo";

const ON_COMPUTER = "(min-width: 1024px)";
const film = (width: 720 | 1600, type: "mp4" | "webp") => `/videos/hero-torra-${width}.${type}`;

/** The film only comes when it helps: never on data saving, on a 2G signal or for who asked for less motion. */
function filmForThisScreen(): string | null {
  if (typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return null;
  return film(window.matchMedia(ON_COMPUTER).matches ? 1600 : 720, "mp4");
}

/** The opening of the store: the roast, filmed, and the two ways of buying. */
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
    <section className="relative isolate flex h-[calc(100svh-var(--header)-var(--bottom-nav)-3.25rem)] min-h-[30rem] items-end overflow-hidden bg-brown-deep lg:h-[calc(100svh-var(--header)-4rem)] lg:min-h-[36rem] lg:items-center">
      <picture>
        <source media={ON_COMPUTER} srcSet={film(1600, "webp")} />
        <img src={film(720, "webp")} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      </picture>
      {src && (
        <video
          ref={video} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setVisible(true)} onError={() => setSrc(null)}
          className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,hsl(var(--scrim)/0.94)_8%,hsl(var(--scrim)/0.62)_48%,hsl(var(--scrim)/0.12)_82%)] lg:bg-[linear-gradient(to_right,hsl(var(--scrim)/0.92)_6%,hsl(var(--scrim)/0.55)_42%,hsl(var(--scrim)/0)_72%)]" />

      <div className="mx-auto w-full max-w-[90rem] px-5 pb-6 text-cream-100 lg:px-[4.5vw] lg:pb-0">
        <p className="font-body text-sm font-medium text-gold-light lg:text-lg">Torrefação artesanal desde {STORE.foundedYear}</p>
        <h1 className="mt-2 max-w-[13ch] font-display text-[clamp(2.75rem,12.6vw,4rem)] leading-[1.02] text-white lg:mt-5 lg:text-[clamp(4rem,6.4vw,7rem)]">
          Cada xícara, <em className="block font-medium text-gold-light">uma experiência</em>
        </h1>
        <p className="mt-3 max-w-[34ch] font-body text-[17px] leading-snug text-cream-200 lg:mt-6 lg:text-xl lg:leading-relaxed">
          Café especial torrado em Andradina, moído para o seu preparo e entregue em todo o Brasil.
        </p>
        <div className="mt-5 grid gap-2.5 sm:flex lg:mt-9 lg:gap-4">
          <Button asChild size="lg" className="lg:min-h-14 lg:px-10 lg:text-lg"><Link to="/cafes">Comprar café <ArrowRight aria-hidden="true" /></Link></Button>
          <Button asChild size="lg" variant="outline" className="border-white/60 bg-brown-deep/30 text-white backdrop-blur-sm hover:border-white hover:bg-white/10 lg:min-h-14 lg:px-10 lg:text-lg">
            <Link to="/assinatura">Assinar por {formatBRL(CLUB_FROM_PRICE)} ao mês</Link>
          </Button>
        </div>
      </div>

      {src && visible && (
        <button type="button" onClick={toggle} aria-label={paused ? "Continuar o vídeo" : "Pausar o vídeo"} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-brown-deep/50 text-white backdrop-blur-sm transition-colors hover:bg-brown-deep/80 lg:bottom-6 lg:right-[4.5vw] lg:top-auto">
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </section>
  );
};

export default HeroFilm;
