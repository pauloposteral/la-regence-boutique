import { useRef, useState } from "react";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import { thumbnail, type ProductPhoto } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: ProductPhoto[];
  productName: string;
}

/** Photos in a strip the finger swipes (native scroll), edge to edge; the thumbnails rest on the photo. */
const ProductGallery = ({ images, productName }: ProductGalleryProps) => {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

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
            <AlbumPhoto src={image.url} alt={image.alt_text || productName} eager={i === 0} className="object-[50%_60%] lg:object-[50%_100%]" />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="absolute bottom-3 left-5 flex gap-2 lg:bottom-6 lg:left-6 lg:gap-3">
          {images.map((image, i) => (
            <button key={image.url} type="button" onClick={() => show(i)} aria-label={`Ver foto ${i + 1} de ${images.length}`} aria-current={i === current}
              className={cn("h-11 w-11 overflow-hidden rounded-lg border-2 bg-photo shadow-md transition-colors lg:h-16 lg:w-16", i === current ? "border-gold" : "border-background/80 hover:border-background")}>
              <img src={thumbnail(image.url)} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_75%]" />
            </button>
          ))}
        </div>
      )}
    </>
  );
};

export default ProductGallery;
