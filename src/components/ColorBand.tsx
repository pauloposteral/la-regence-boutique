import type { ReactNode } from "react";
import CoffeeBranch from "@/components/CoffeeBranch";
import { localSrcSet } from "@/lib/productPhotos";
import { TONES, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface ColorBandProps {
  tone: Tone;
  title: string;
  longTitle?: boolean;
  children?: ReactNode;
  /** A color photo whose ground is the color of the band, so the object stands on the page. The branch of the pack comes when there is none. */
  photo?: string;
  /** Place of the object inside the photo. */
  photoClass?: string;
  /** Someone in the scene, on the computer. On the phone the person comes in one of the panels. */
  person?: ReactNode;
}

/**
 * Opening of a page: what it is, on one of the colors of the pack, with the stamped edge of the label at the foot.
 * On the phone it is short, because the page is one screen; on the computer it opens the page.
 */
const ColorBand = ({ tone, title, longTitle = false, children, photo, photoClass, person }: ColorBandProps) => {
  const look = TONES[tone];
  return (
    <header className={cn("stamp-foot relative isolate shrink-0 overflow-hidden", look.ground)}>
      <div className="mx-auto max-w-[90rem] px-5 lg:px-[4.5vw]">
        <div className="flex max-w-[74%] flex-col justify-center pb-5 pt-3.5 sm:max-w-[60%] lg:min-h-[21rem] lg:max-w-[60%] lg:pb-14 lg:pt-14">
          <h1 className={cn("arrives-title type-page", longTitle ? "max-lg:!text-[min(1.9rem,7.6vw)]" : "max-lg:!text-[2.25rem]", look.title)}>{title}</h1>
          {children && <div className={cn("arrives max-w-[38ch] font-body max-lg:[@media(max-height:700px)]:hidden text-base leading-snug lg:mt-3 lg:max-w-[42ch] lg:text-[1.375rem]", look.text)}>{children}</div>}
        </div>
      </div>
      {person ? (
        <div className="arrives-thing absolute bottom-0 right-[max(0px,calc(50%-45rem))] -z-10 hidden h-full w-[36rem] [mask-image:linear-gradient(to_right,transparent,black_22%)] lg:block">{person}</div>
      ) : photo ? (
        <img
          src={photo} srcSet={localSrcSet(photo)} sizes="(min-width: 1024px) 30rem, 45vw" alt="" fetchPriority="high" decoding="async" draggable={false}
          className={cn("arrives-thing absolute bottom-0 right-0 -z-10 h-full w-[36%] object-cover [mask-image:linear-gradient(to_right,transparent,black_18%)] lg:right-[max(0px,calc(50%-45rem))] lg:w-[34rem]", photoClass)}
        />
      ) : (
        <CoffeeBranch className={cn("arrives-thing absolute -right-14 bottom-0 -z-10 w-[10rem] sm:-right-6 sm:w-[12rem] lg:bottom-6 lg:right-[max(1rem,calc(50%-43rem))] lg:w-[34rem]", look.branch)} />
      )}
    </header>
  );
};

export default ColorBand;
