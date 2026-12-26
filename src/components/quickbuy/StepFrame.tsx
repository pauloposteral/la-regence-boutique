import type { ReactNode } from "react";

interface StepFrameProps {
  onSubmit?: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** The body of a step scrolls; what finishes it stays under the thumb. */
const StepFrame = ({ onSubmit, children, footer }: StepFrameProps) => (
  <form noValidate onSubmit={(event) => { event.preventDefault(); onSubmit?.(); }} className="flex min-h-0 flex-1 flex-col">
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3 pt-0.5 lg:px-10 lg:pb-5">{children}</div>
    {footer && <div className="border-t border-cream-500 bg-background px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:px-10 lg:pb-6 lg:pt-4">{footer}</div>}
  </form>
);

export default StepFrame;
