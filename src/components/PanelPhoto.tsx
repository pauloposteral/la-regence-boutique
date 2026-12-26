import type { ReactNode } from "react";
import { PEOPLE, type PersonName } from "@/components/PersonPhoto";
import { localSrcSet } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface PanelPhotoProps {
  /** Someone of the store, or the address of another photo. */
  name?: PersonName;
  src?: string;
  className?: string;
  /** Something else in place of the photo. */
  children?: ReactNode;
}

/**
 * Fills the room that a short answer leaves at the foot of its panel. The panel has to be a column with its full height.
 * It appears only where it fits (`.panel-photo`), and makes way when an answer opens. It says nothing the text does not say, so it is silent.
 */
const PanelPhoto = ({ name, src = name && PEOPLE[name].src, className, children }: PanelPhotoProps) => (
  <div className="panel-photo">
    {children ?? <img src={src} srcSet={src && localSrcSet(src)} sizes="(min-width: 1024px) 42vw, 92vw" alt="" loading="lazy" decoding="async" draggable={false} className={cn("bg-photo object-cover", className)} />}
  </div>
);

export default PanelPhoto;
