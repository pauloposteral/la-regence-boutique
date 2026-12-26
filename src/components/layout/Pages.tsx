import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const arrow = "flex h-12 touch-manipulation items-center text-plum transition-opacity disabled:opacity-25";

interface PagesProps {
  /** What is being read, for who listens to the page. */
  label: string;
  children: ReactNode;
  className?: string;
}

/**
 * A text in pages, like a book: on the phone it never scrolls down, it turns. The browser itself breaks the text into
 * columns of one screen each, so any content fits, at any size of letter. On the computer it is an ordinary text.
 */
const Pages = ({ label, children, className }: PagesProps) => {
  const book = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [total, setTotal] = useState(1);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const view = book.current;
    const content = text.current;
    if (!view || !content || typeof ResizeObserver === "undefined") return;
    // WHY the text and not the book: the marks of the pages are inside the book and would hold it at its old length.
    const count = () => setTotal(view.clientWidth > 0 ? Math.max(1, Math.ceil((content.scrollWidth - 24) / view.clientWidth)) : 1);
    const observer = new ResizeObserver(count);
    observer.observe(view);
    for (const child of Array.from(content.children)) observer.observe(child);
    count();
    return () => observer.disconnect();
  }, [children]);

  const turn = (to: number) => {
    const view = book.current;
    if (!view) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ left: Math.min(total - 1, Math.max(0, to)) * view.clientWidth, behavior: still ? "auto" : "smooth" });
  };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col lg:block", className)}>
      <div ref={book} data-track role="region" aria-label={label} tabIndex={0}
        onScroll={(event) => setPage(Math.round(event.currentTarget.scrollLeft / Math.max(1, event.currentTarget.clientWidth)))}
        className="relative min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] focus-visible:-outline-offset-4 lg:overflow-visible lg:focus-visible:outline-none [&::-webkit-scrollbar]:hidden">
        <div ref={text} className="book h-full px-5 pt-5 lg:h-auto lg:p-0">{children}</div>
        {Array.from({ length: total }, (_, index) => <span key={index} aria-hidden="true" className="pointer-events-none absolute top-0 h-px w-full snap-start lg:hidden" style={{ left: `${index * 100}%` }} />)}
      </div>
      {total > 1 && (
        // WHY the count at the left: in the middle it would stay behind the Tião of the bar.
        <div className="flex shrink-0 items-center justify-between border-t border-cream-500 bg-background px-2 font-body lg:hidden">
          <p className="flex items-center text-[15px] tabular-nums text-brown">
            <button type="button" onClick={() => turn(page - 1)} disabled={page === 0} aria-label="Página anterior" className={cn(arrow, "w-11 justify-center")}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></button>
            <span aria-live="polite">{page + 1} de {total}</span>
          </p>
          <button type="button" onClick={() => turn(page + 1)} disabled={page >= total - 1} className={cn(arrow, "pl-4 pr-1 text-base font-semibold")}>Próxima <ChevronRight className="h-6 w-6" aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
};

export default Pages;
