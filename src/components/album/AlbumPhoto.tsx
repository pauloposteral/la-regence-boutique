import { localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

/** Half of the computer screen, the whole width of the phone. */
export const ALBUM_SIZES = "(min-width: 1024px) 52vw, 100vw";

interface AlbumPhotoProps {
  src: string;
  alt: string;
  eager?: boolean;
  className?: string;
}

/** One photo that fills its frame. */
const AlbumPhoto = ({ src, alt, eager = false, className }: AlbumPhotoProps) => (
  <img
    src={src}
    srcSet={localSrcSet(src)}
    sizes={ALBUM_SIZES}
    alt={alt}
    loading={eager ? "eager" : "lazy"}
    fetchPriority={eager ? "high" : "auto"}
    decoding="async"
    draggable={false}
    className={cn("absolute inset-0 h-full w-full object-cover", className)}
  />
);

export default AlbumPhoto;
