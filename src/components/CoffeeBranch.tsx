import { cn } from "@/lib/utils";

const LEAF = "M0 0C16-25 38-19 52-31 65-26 79-31 91-20 105-17 112-6 130 0 111 4 105 16 91 17 79 29 64 22 52 28 38 20 17 22 0 0Z";
const RIB = "M5 0C40-3 88-2 118 0M40-1l14-15M66-1l13-14M46 0l12 14M72 0l12 11";

/** Where each leaf leaves the stem: x, y, turn, size. */
const LEAVES = [[64, 150, -128, 0.78], [96, 142, 62, 0.92], [168, 112, -84, 1.02], [188, 106, 38, 1.12], [262, 78, -62, 0.96], [286, 68, 24, 1.04], [338, 48, -22, 0.9]] as const;
/** Each cherry: x, y, radius, which of the three reds of the pack. */
const CHERRIES = [[132, 142, 15, 0], [154, 156, 16, 1], [140, 168, 14, 2], [238, 104, 16, 1], [258, 116, 15, 0], [240, 128, 14, 2], [318, 78, 13, 0], [332, 92, 12, 1]] as const;
const REDS = ["hsl(4 78% 55%)", "hsl(2 66% 44%)", "hsl(338 58% 30%)"];

/** The coffee branch printed on the LR Caramelo pack, redrawn in vector. Decorative; the leaves take the color of the text. */
const CoffeeBranch = ({ className }: { className?: string }) => (
  <svg viewBox="0 -36 470 288" aria-hidden="true" focusable="false" className={cn("pointer-events-none select-none", className)}>
    <path d="M8 172C90 158 150 122 214 96 270 74 320 54 372 34" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    {LEAVES.map(([x, y, turn, size]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
        <path d={LEAF} fill="currentColor" />
        <path d={RIB} fill="none" stroke="hsl(var(--label))" strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ))}
    {CHERRIES.map(([x, y, r, red]) => (
      <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r={r} fill={REDS[red]} />
        <circle cx={x - r * 0.32} cy={y - r * 0.36} r={r * 0.2} fill="#fff" fillOpacity="0.35" />
      </g>
    ))}
  </svg>
);

export default CoffeeBranch;
