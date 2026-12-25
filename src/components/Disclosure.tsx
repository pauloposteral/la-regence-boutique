import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/** A title that opens its text. WHY <details>: the text is in the page even when closed, for Google and for the search of the browser. */
const Disclosure = ({ title, open = false, children }: { title: string; open?: boolean; children: ReactNode }) => (
  <details open={open} className="group border-b border-cream-500">
    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-brown-dark hover:text-gold-ink [&::-webkit-details-marker]:hidden">
      <h2 className="font-body text-lg font-semibold lg:text-xl">{title}</h2>
      <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
    </summary>
    <div className="pb-6 font-body text-base leading-relaxed text-brown">{children}</div>
  </details>
);

export default Disclosure;
