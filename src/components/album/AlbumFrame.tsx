import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AlbumFrameProps {
  photo: ReactNode;
  children: ReactNode;
  /** Fits the whole opening in one screen: the photo takes what the words leave. Used where nothing follows inside the frame. */
  oneScreen?: boolean;
  /** Hides the photo on the phone, where a form has to come first. */
  photoOnComputerOnly?: boolean;
  className?: string;
}

/**
 * A page of the La Regence album, the same composition as the cakes catalogue (caferia.com.br/lr): the photo
 * fills the top of the phone or the left half of the computer, edge to edge, and the words stay on paper.
 */
const AlbumFrame = ({ photo, children, oneScreen = false, photoOnComputerOnly = false, className }: AlbumFrameProps) => (
  <div
    className={cn(
      "lg:grid lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]",
      oneScreen && "grid h-[calc(100svh-var(--bottom-nav))] min-h-[31rem] grid-rows-[minmax(10rem,1fr)_auto] lg:h-[100dvh] lg:min-h-[42rem] lg:grid-rows-1",
      className,
    )}
  >
    <div
      className={cn(
        "relative overflow-hidden bg-photo",
        photoOnComputerOnly && "hidden lg:block",
        oneScreen ? "min-h-0" : "aspect-[12/13] max-h-[56svh] w-full lg:sticky lg:top-0 lg:aspect-auto lg:h-[100dvh] lg:max-h-none",
      )}
    >
      {photo}
    </div>
    <div className={cn("min-w-0 px-5 lg:px-[4.5vw]", oneScreen ? "flex flex-col justify-center pb-4 pt-5 lg:pb-10 lg:pt-28" : photoOnComputerOnly ? "pb-12 pt-24 lg:pb-20 lg:pt-32" : "pb-14 pt-6 lg:pb-24 lg:pt-32")}>
      {children}
    </div>
  </div>
);

export default AlbumFrame;
