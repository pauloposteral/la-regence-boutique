import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AlbumFrame from "@/components/album/AlbumFrame";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import { Button } from "@/components/ui/button";
import { useProdutos } from "@/hooks/useProdutos";
import { albumPages, type AlbumPage } from "@/lib/album";
import { thumbnail } from "@/lib/productPhotos";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Finger travel that turns the page; less than this is a tap or a scroll. */
const SWIPE_PX = 48;

const Words = ({ page }: { page: AlbumPage }) => (
  <>
    <h2 className="font-display text-[clamp(2.25rem,min(11.4vw,7svh),4rem)] leading-[0.98] text-brown-dark lg:text-[clamp(3.25rem,min(5.2vw,10vh),6rem)]">{page.name}</h2>
    <p className="mt-2 line-clamp-2 max-w-[34ch] font-body text-base leading-snug text-brown sm:text-lg lg:mt-4 lg:text-xl lg:leading-snug">{page.text}</p>
    <p className="mt-3 flex flex-wrap items-baseline gap-x-3 lg:mt-7">
      <span className="font-display text-3xl tabular-nums text-brown-dark lg:text-5xl">{formatBRL(page.price)}{page.per && <span className="ml-1.5 font-body text-base font-medium tracking-normal lg:text-xl">{page.per}</span>}</span>
      <span className="font-body text-base text-gold-ink">{page.note}</span>
    </p>
  </>
);

/**
 * The opening of the store: one coffee per page, as in the cakes catalogue. The club comes first because it is
 * what the house wants to grow; the coffees on sale follow, straight from the catalogue.
 */
const CoffeeAlbum = () => {
  const { data: products = [] } = useProdutos();
  const pages = useMemo(() => albumPages(products), [products]);
  const [current, setCurrent] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));
  const start = useRef<{ x: number; y: number } | null>(null);
  const page = pages[Math.min(current, pages.length - 1)];

  // The other photos come after the first one is on the screen, so turning the page is instant.
  useEffect(() => {
    if (pages.length < 2) return;
    const load = () => setSeen(new Set(pages.map((_, i) => i)));
    const timer = window.setTimeout(load, 1500);
    return () => window.clearTimeout(timer);
  }, [pages]);

  const turnTo = (index: number) => {
    const next = (index + pages.length) % pages.length;
    setSeen((before) => new Set(before).add(next));
    setCurrent(next);
  };

  return (
    <section aria-label="Cafés e Clube La Regence">
      <AlbumFrame
        oneScreen
        photo={
          <div
            className="absolute inset-0 touch-pan-y"
            onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
            onPointerUp={(e) => {
              const from = start.current;
              start.current = null;
              if (!from) return;
              const across = e.clientX - from.x;
              if (Math.abs(across) > SWIPE_PX && Math.abs(across) > Math.abs(e.clientY - from.y)) turnTo(current + (across < 0 ? 1 : -1));
            }}
          >
            {pages.map((item, i) => seen.has(i) && (
              <div key={item.key} aria-hidden={i !== current} className={cn("absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none", i === current ? "opacity-100" : "opacity-0")}>
                <AlbumPhoto src={item.photo.url} alt={i === current ? item.photo.alt_text ?? item.name : ""} eager={i === 0} className="object-[50%_82%] lg:object-[50%_100%]" />
              </div>
            ))}
          </div>
        }
      >
        <h1 className="mb-1.5 font-body text-sm font-semibold text-gold-ink lg:mb-4 lg:text-base">Café especial da nossa torrefação</h1>
        <Words page={page} />
        <Button asChild size="lg" className="mt-4 w-full sm:w-auto sm:self-start lg:mt-8">
          <Link to={page.to}>{page.action}</Link>
        </Button>
        {pages.length > 1 && (
          <div role="group" aria-label="Escolher o que ver" className="mt-4 grid grid-cols-3 gap-3 lg:mt-12 lg:max-w-[34rem] lg:gap-5">
            {pages.map((item, i) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={i === current}
                aria-label={item.name}
                onClick={() => turnTo(i)}
                className={cn("h-[clamp(3.25rem,9svh,5rem)] overflow-hidden rounded-xl bg-photo transition-shadow lg:h-[clamp(5rem,15vh,8rem)]", i === current ? "shadow-[0_0_0_3px_hsl(var(--background)),0_0_0_5px_hsl(var(--gold-ink))]" : "hover:shadow-[0_0_0_3px_hsl(var(--background)),0_0_0_4px_hsl(var(--input))]")}
              >
                <img src={thumbnail(item.photo.url)} alt="" width={240} height={300} decoding="async" className="h-full w-full object-cover object-[50%_72%]" />
              </button>
            ))}
          </div>
        )}
      </AlbumFrame>
    </section>
  );
};

export default CoffeeAlbum;
