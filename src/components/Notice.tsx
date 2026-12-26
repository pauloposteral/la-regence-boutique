import type { ReactNode } from "react";
import TiaoPose, { type TiaoPoseName } from "@/components/tiao/TiaoPose";

interface NoticeProps {
  pose: TiaoPoseName;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** Help that comes after the way on. */
  footnote?: ReactNode;
}

/** A page with one thing to say: the Tião, the message and the way on, in one screen. */
const Notice = ({ pose, title, children, actions, footnote }: NoticeProps) => (
  <section className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-5 pb-9 pt-5 text-center lg:min-h-[calc(100svh-var(--header))] lg:py-10">
    <span className="relative isolate">
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 -z-10 h-[min(11rem,19svh)] w-[min(11rem,19svh)] lg:h-44 lg:w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-marigold" />
      <TiaoPose pose={pose} size={160} className="h-[min(10rem,17svh)] w-auto lg:h-40" />
    </span>
    <h1 className="type-page mt-4 text-plum max-lg:!text-[2.35rem] lg:mt-6">{title}</h1>
    {children && <div className="mt-3 space-y-2 text-pretty font-body text-lg leading-snug text-brown lg:mt-5">{children}</div>}
    {actions && <div className="mt-5 flex w-full lg:mt-7 flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">{actions}</div>}
    {footnote}
  </section>
);

export default Notice;
