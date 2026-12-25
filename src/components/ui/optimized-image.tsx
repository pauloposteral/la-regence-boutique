import { useState, useRef, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { localSrcSet } from "@/lib/productPhotos";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Original image URL */
  src: string;
  alt: string;
  /** Aspect ratio class e.g. "aspect-[3/4]" — used for CLS prevention */
  aspectRatio?: string;
  /** Show skeleton placeholder while loading */
  showSkeleton?: boolean;
  /** Disable lazy loading (for above-the-fold images) */
  eager?: boolean;
  /** Additional wrapper className */
  wrapperClassName?: string;
  /** sizes attr for responsive srcset (defaults to a reasonable fluid value) */
  sizes?: string;
}

/**
 * Build a Supabase Image Transformation URL when src points to a Supabase storage object.
 * Falls back to the original URL for non-Supabase sources.
 */
function transformSupabase(src: string, width: number, format: "webp" | "avif" | "auto" = "webp"): string {
  if (!src) return src;
  // Supabase storage public path: /storage/v1/object/public/<bucket>/<path>
  const idx = src.indexOf("/storage/v1/object/public/");
  if (idx === -1) return src;
  const rendered = src.replace(
    "/storage/v1/object/public/",
    "/storage/v1/render/image/public/"
  );
  const sep = rendered.includes("?") ? "&" : "?";
  return `${rendered}${sep}width=${width}&quality=78${format !== "auto" ? `&format=${format}` : ""}`;
}

function buildSrcSet(src: string, widths: number[], format: "webp" = "webp"): string {
  return widths
    .map((w) => `${transformSupabase(src, w, format)} ${w}w`)
    .join(", ");
}

/**
 * OptimizedImage — progressive image loading with:
 * - Native lazy loading + IntersectionObserver
 * - Shimmer skeleton (on-brand cream gradient) for CLS=0
 * - WebP via Supabase Image Transformation (AVIF removed — not supported)
 * - Cinematic scale + fade-in
 */
const DEFAULT_WIDTHS = [320, 480, 640, 800, 1080, 1440];
export const CARD_WIDTHS = [240, 320, 480, 640];

const OptimizedImage = ({
  src,
  alt,
  aspectRatio,
  showSkeleton = true,
  eager = false,
  wrapperClassName,
  className,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  ...props
}: OptimizedImageProps) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(eager);
  const imgRef = useRef<HTMLImageElement>(null);

  const { fallbackSrc, srcSetWebp } = useMemo(() => {
    const isSupabase = src?.includes("/storage/v1/object/public/");
    return {
      fallbackSrc: isSupabase ? transformSupabase(src, 800, "webp") : src,
      srcSetWebp: isSupabase ? buildSrcSet(src, DEFAULT_WIDTHS, "webp") : localSrcSet(src),
    };
  }, [src]);

  useEffect(() => {
    if (eager) return;
    const el = imgRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager]);

  if (error) {
    return (
      <div className={cn("h-full w-full", aspectRatio, wrapperClassName)}>
        <PhotoPlaceholder label={alt} />
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-cream-100", aspectRatio, wrapperClassName)}>
      {showSkeleton && !loaded && (
        <div
          className="absolute inset-0 bg-gradient-to-br from-cream-100 via-cream-200 to-cream-100 bg-[length:200%_100%] animate-[shimmer_1.6s_ease-in-out_infinite]"
          aria-hidden="true"
        />
      )}
      <picture>
        {inView && srcSetWebp && <source type="image/webp" srcSet={srcSetWebp} sizes={sizes} />}
        <img
          ref={imgRef}
          src={inView ? fallbackSrc : undefined}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={cn(
            "w-full h-full object-cover transition-[opacity,transform] duration-700 ease-out",
            loaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.02]",
            className
          )}
          {...props}
        />
      </picture>
    </div>
  );
};

export default OptimizedImage;
