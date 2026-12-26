import { useRef, useState } from "react";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import LivePack from "@/components/motion/LivePack";
import StageSet from "@/components/stage/StageSet";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { thumbnail, type ProductPhoto } from "@/lib/productPhotos";
import { packArt } from "@/lib/packArt";
import { TONES } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  slug: string;
  images: ProductPhoto[];
  productName: string;
  /** Receives the place of the whole pack, for the one in three dimensions. */
  stageRef?: (place: HTMLElement | null) => void;
}

/** Photos in a strip the finger swipes (native scroll), edge to edge; the thumbnails rest on the photo. */
const ProductGallery = ({ slug, images: photos, productName, stageRef }: ProductGalleryProps) => {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const art = packArt(slug);
  // The whole pack on its color opens the album; then someone with it, and the photos of the catalogue.
  const images: ProductPhoto[] = [...(art ? [{ url: art.scene, alt_text: photos[0]?.alt_text ?? productName, principal: true }] : []), ...(art?.person ? [art.person] : []), ...photos];

  if (images.length === 0) return <PhotoPlaceholder label={productName} />;

  const show = (index: number) => {
    const element = strip.current;
    if (element) element.scrollTo({ left: element.clientWidth * index, behavior: "smooth" });
  };
  const follow = () => {
    const element = strip.current;
    if (element) setCurrent(Math.round(element.scrollLeft / Math.max(1, element.clientWidth)));
  };

  return (
    <>
      <div ref={strip} onScroll={follow} tabIndex={0} role="group" aria-label={`Fotos de ${productName}`}
        className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto focus-visible:-outline-offset-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {images.map((image, i) => (
          <div key={image.url} className="relative h-full w-full shrink-0 snap-center">
            {image.url === art?.scene
              ? <div data-stage className={cn("relative h-full p-[6%] pb-[15%]", TONES[art.ground].ground)}><StageSet tone={art.ground} shade={null} /><div ref={stageRef} className="relative h-full"><LivePack art={art} piece="scene" alt={image.alt_text ?? ""} eager sizes="46vw" /></div></div>
              : <AlbumPhoto src={image.url} alt={image.alt_text || productName} className={image.url === art?.person?.url ? "object-[50%_40%]" : "object-[50%_100%]"} />}
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="absolute bottom-3 left-5 flex gap-2 lg:bottom-6 lg:left-6 lg:gap-3">
          {images.map((image, i) => (
            <button key={image.url} type="button" onClick={() => show(i)} aria-label={`Ver foto ${i + 1} de ${images.length}`} aria-current={i === current}
              className={cn("h-11 w-11 overflow-hidden rounded-lg border-2 bg-photo shadow-md transition-colors lg:h-16 lg:w-16", i === current ? "border-gold" : "border-background/80 hover:border-background")}>
              <img src={thumbnail(image.url)} alt="" loading="lazy" className={cn("h-full w-full", image.url === art?.scene ? cn("object-contain p-1", TONES[art.ground].ground) : "object-cover object-[50%_40%]")} />
            </button>
          ))}
        </div>
      )}
    </>
  );
};

export default ProductGallery;
