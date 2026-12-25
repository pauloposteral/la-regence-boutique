import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { thumbnail } from "@/lib/productPhotos";
import { TONES, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

interface RowLinkProps {
  to: string;
  photo?: string;
  title: string;
  text: string;
  /** Opens a section by itself instead of sitting among the lines of another one. */
  large?: boolean;
  /** Puts the line on one color of the pack, as a panel of its own. */
  tone?: Tone;
}

/** A line of the store that leads somewhere: small photo, name, what it costs. */
const RowLink = ({ to, photo, title, text, large = false, tone }: RowLinkProps) => (
  <Link to={to} className={cn("group flex items-center gap-4 py-3", large && "py-4 lg:gap-8 lg:py-6", tone && cn("rounded-3xl p-3 pr-4 lg:p-5 lg:pr-9", TONES[tone].ground))}>
    {photo && <img src={thumbnail(photo)} alt="" width={240} height={240} loading="lazy" className={cn("h-16 w-16 shrink-0 rounded-lg bg-photo object-cover object-[50%_80%]", large && "h-20 w-20 rounded-xl lg:h-36 lg:w-36")} />}
    <span className="min-w-0 flex-1 font-body leading-snug">
      <strong className={cn("block text-balance font-semibold text-brown-dark", large ? "font-display text-2xl font-normal leading-tight lg:text-5xl" : "text-base", tone && TONES[tone].title)}>{title}</strong>
      <span className={cn("block text-[15px] text-brown", large && "mt-1 text-base lg:mt-2 lg:text-xl", tone && TONES[tone].text)}>{text}</span>
    </span>
    <ArrowRight className={cn("h-5 w-5 shrink-0 text-gold-ink transition-transform group-hover:translate-x-1", large && "h-6 w-6 lg:h-8 lg:w-8", tone && TONES[tone].title)} aria-hidden="true" />
  </Link>
);

export default RowLink;
