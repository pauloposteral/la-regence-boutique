import type { ReactNode } from "react";
import CoffeeBranch from "@/components/CoffeeBranch";
import { localSrcSet } from "@/lib/productPhotos";
import { TONES, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface ColorBandProps {
  tone: Tone;
  title: string;
  children?: ReactNode;
  /** A color photo whose ground is the color of the band, so the object stands on the page. The branch of the pack comes when there is none. */
  photo?: string;
  /** Place of the object inside the photo. */
  photoClass?: string;
}

/** Opening of a page: what it is, on one of the colors of the pack, with the stamped edge of the label at the foot. */
const ColorBand = ({ tone, title, children, photo, photoClass }: ColorBandProps) => {
  const look = TONES[tone];
  return (
    <header className={cn("stamp-foot relative isolate overflow-hidden", look.ground)}>
      <div className="mx-auto max-w-[90rem] px-5 lg:px-[4.5vw]">
        <div className="flex min-h-[11.75rem] max-w-[70%] flex-col justify-center pb-8 pt-7 sm:max-w-[60%] lg:min-h-[21rem] lg:max-w-[60%] lg:pb-14 lg:pt-14">
          <h1 className={cn("type-page", look.title)}>{title}</h1>
          {children && <div className={cn("mt-1.5 max-w-[22ch] font-body text-[17px] leading-snug lg:mt-3 lg:max-w-[42ch] lg:text-[1.375rem]", look.text)}>{children}</div>}
        </div>
      </div>
      {photo ? (
        <img
          src={photo} srcSet={localSrcSet(photo)} sizes="(min-width: 1024px) 30rem, 45vw" alt="" fetchPriority="high" decoding="async" draggable={false}
          className={cn("absolute bottom-0 right-0 -z-10 h-full w-[46%] object-cover [mask-image:linear-gradient(to_right,transparent,black_18%)] lg:right-[max(0px,calc(50%-45rem))] lg:w-[34rem]", photoClass)}
        />
      ) : (
        <CoffeeBranch className={cn("absolute -right-20 bottom-1 -z-10 w-[14.5rem] sm:-right-6 sm:w-[17rem] lg:bottom-6 lg:right-[max(1rem,calc(50%-43rem))] lg:w-[34rem]", look.branch)} />
      )}
    </header>
  );
};

export default ColorBand;
