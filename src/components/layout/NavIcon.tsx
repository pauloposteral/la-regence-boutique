import { cn } from "@/lib/utils";

export type NavIconName = "cafes" | "clube" | "sacola" | "conta" | "menu" | "lupa";

/**
 * Icons of the header and of the bar at the thumb, drawn for the dark ground of the pack: the body in the paper of the label and one
 * detail in the gold of the crest. WHY not `StoreIcon`: those pieces are dark brown and disappear at 26 pixels.
 * The detail takes the color of `--detail`, so an icon at rest is of one color and the chosen one lights up.
 */
const NavIcon = ({ name, className }: { name: NavIconName; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn("h-7 w-7 shrink-0", className)} fill="currentColor">
    {name === "cafes" && (
      <>
        <path d="M6.6 2.2h10.8c.5 0 .9.3 1 .8l.9 4.2c.1.3.1.6.1.9v12.1c0 .9-.7 1.6-1.6 1.6H6.2c-.9 0-1.6-.7-1.6-1.6V8.1c0-.3 0-.6.1-.9L5.6 3c.1-.5.5-.8 1-.8Z" />
        <path d="M4.6 10.6h14.8v7H4.6z" fill="var(--detail)" />
        <g transform="rotate(32 12 14.1)"><ellipse cx="12" cy="14.1" rx="1.9" ry="2.7" fill="var(--hole)" /></g>
      </>
    )}
    {name === "clube" && (
      <>
        <path d="M7 1.8c.6 0 1.1.5 1.1 1.1v1h7.8v-1a1.1 1.1 0 0 1 2.2 0v1h1c1.2 0 2.1.9 2.1 2.1v14c0 1.2-.9 2.1-2.1 2.1H4.9c-1.2 0-2.1-.9-2.1-2.1V6c0-1.2.9-2.1 2.1-2.1h1v-1C5.9 2.3 6.4 1.8 7 1.8Z" />
        <path d="M4.7 9h14.6v10.4c0 .5-.4.8-.8.8h-13a.8.8 0 0 1-.8-.8Z" fill="var(--hole)" />
        <g transform="rotate(32 12 14.6)">
          <ellipse cx="12" cy="14.6" rx="3.1" ry="4.4" fill="var(--detail)" />
          <path d="M12.5 10.5c-1.7 1.5.7 3-.3 4.2-1 1.2-1.3 2.3-.6 4" fill="none" stroke="var(--hole)" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </>
    )}
    {name === "sacola" && (
      <>
        <path d="M5.3 7.6h13.4c.8 0 1.5.6 1.6 1.5l1 11c.1 1-.7 1.9-1.7 1.9H4.4c-1 0-1.8-.9-1.7-1.9l1-11c.1-.9.8-1.5 1.6-1.5Z" />
        <path d="M8.2 11.3V6.2a3.8 3.8 0 0 1 7.6 0v5.1" fill="none" stroke="var(--hole)" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M8.2 11.3V6.2a3.8 3.8 0 0 1 7.6 0v5.1" fill="none" stroke="var(--detail)" strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
    {name === "conta" && (
      <>
        <path d="M12 13.6c5 0 9 3 9 7.1 0 .7-.6 1.3-1.3 1.3H4.3c-.7 0-1.3-.6-1.3-1.3 0-4.1 4-7.1 9-7.1Z" />
        <circle cx="12" cy="7.2" r="5" fill="var(--detail)" />
      </>
    )}
    {name === "menu" && <path d="M4 5.2h16a1.2 1.2 0 0 1 0 2.4H4a1.2 1.2 0 0 1 0-2.4Zm0 5.6h16a1.2 1.2 0 0 1 0 2.4H4a1.2 1.2 0 0 1 0-2.4Zm0 5.6h10a1.2 1.2 0 0 1 0 2.4H4a1.2 1.2 0 0 1 0-2.4Z" />}
    {name === "lupa" && <path d="M10.5 3a7.5 7.5 0 0 1 6 12l4.1 4a1.2 1.2 0 0 1-1.7 1.7l-4-4.1A7.5 7.5 0 1 1 10.5 3Zm0 2.4a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2Z" />}
  </svg>
);

export default NavIcon;
