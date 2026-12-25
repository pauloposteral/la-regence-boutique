import { useRef, useState } from "react";
import OptimizedImage from "@/components/ui/optimized-image";
import PhotoPlaceholder from "@/components/ui/photo-placeholder";
import type { ProductPhoto } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: ProductPhoto[];
  productName: string;
}

/**
 * Photos in a strip the finger swipes (native scroll); on the computer the thumbnails move it.
 * WHY square on the phone: name and price have to show on the first screen.
 */
const ProductGallery = ({ images, productName }: ProductGalleryProps) => {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  if (images.length === 0) {
    return <div className="aspect-square overflow-hidden rounded-2xl border border-cream-400 lg:sticky lg:top-28"><PhotoPlaceholder label={productName} /></div>;
  }

  const show = (index: number) => {
    const element = strip.current;
    if (element) element.scrollTo({ left: element.clientWidth * index, behavior: "smooth" });
  };
  const follow = () => {
    const element = strip.current;
    if (element) setCurrent(Math.round(element.scrollLeft / Math.max(1, element.clientWidth)));
  };

  return (
    <div className="lg:sticky lg:top-28">
      <div ref={strip} onScroll={follow} tabIndex={0} role="group" aria-label={`Fotos de ${productName}`}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-cream-400 bg-cream-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {images.map((image, i) => (
          <div key={image.url} className="relative aspect-square w-full shrink-0 snap-center overflow-hidden lg:aspect-[4/5]">
            <OptimizedImage src={image.url} alt={image.alt_text || productName} eager={i === 0} sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3">
          {images.map((image, i) => (
            <button key={image.url} type="button" onClick={() => show(i)} aria-label={`Ver foto ${i + 1} de ${images.length}`} aria-current={i === current}
              className={cn("h-14 w-12 overflow-hidden rounded-xl border-2 transition-colors lg:h-20 lg:w-16", i === current ? "border-gold" : "border-transparent opacity-70 hover:opacity-100")}>
              <img src={image.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
