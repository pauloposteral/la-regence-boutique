import { packArt, type PackArt } from "@/lib/packArt";
import { localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface PackPhotoProps {
  slug?: string;
  /** For what is not a coffee, like the box of the club. */
  art?: PackArt;
  /** The photo of the catalogue, for a product without a cut-out. */
  photo?: string;
  /** `pack` is the pack alone, for small places; `scene` brings what the coffee tastes of. */
  piece?: "pack" | "scene";
  alt?: string;
  sizes: string;
  eager?: boolean;
  className?: string;
  /** The photo is here, or will not come. */
  onSettled?: () => void;
}

/** The whole pack, never cropped: it fits inside the place it is given and stands on its foot. */
const PackPhoto = ({ slug, art, photo, piece = "pack", alt = "", sizes, eager = false, className, onSettled }: PackPhotoProps) => {
  const known = art ?? (slug ? packArt(slug) : null);
  const src = known ? known[piece] : photo;
  if (!src) return null;
  return (
    <img data-pack src={src} srcSet={localSrcSet(src)} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" draggable={false} onLoad={onSettled} onError={onSettled}
      className={cn("h-full w-full object-contain object-bottom", !known && "rounded-lg", className)} />
  );
};

export default PackPhoto;
