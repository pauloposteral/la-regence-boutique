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
  <section className="mx-auto flex min-h-[calc(100svh-4rem-var(--bottom-nav))] max-w-xl flex-col items-center justify-center px-5 py-10 text-center lg:min-h-[calc(100svh-5rem)]">
    <TiaoPose pose={pose} size={160} />
    <h1 className="mt-5 font-display text-[2.5rem] leading-none text-brown-dark lg:text-6xl">{title}</h1>
    {children && <div className="mt-3 space-y-2 text-pretty font-body text-lg leading-snug text-brown lg:mt-5">{children}</div>}
    {actions && <div className="mt-7 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">{actions}</div>}
    {footnote}
  </section>
);

export default Notice;
