import { cn } from "@/lib/utils";

/** A price that changes under the thumb: only the figures that changed roll into place. Who listens hears the whole price once. */
const RollingText = ({ value, className }: { value: string; className?: string }) => (
  <span className={cn("whitespace-nowrap", className)}>
    <span className="sr-only">{value}</span>
    <span aria-hidden="true" className="inline-flex overflow-hidden">
      {Array.from(value).map((letter, index) => <span key={`${value.length - index}-${letter}`} className="roll whitespace-pre">{letter}</span>)}
    </span>
  </span>
);

export default RollingText;
