import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { thumbnail } from "@/lib/productPhotos";
import { cn } from "@/lib/utils";

interface RowLinkProps {
  to: string;
  photo?: string;
  title: string;
  text: string;
  /** Opens a section by itself instead of sitting among the lines of another one. */
  large?: boolean;
}

/** A line of the store that leads somewhere: small photo, name, what it costs. */
const RowLink = ({ to, photo, title, text, large = false }: RowLinkProps) => (
  <Link to={to} className={cn("group flex items-center gap-4 py-3", large && "py-4 lg:gap-8 lg:py-6")}>
    {photo && <img src={thumbnail(photo)} alt="" width={240} height={240} loading="lazy" className={cn("h-16 w-16 shrink-0 rounded-lg bg-photo object-cover object-[50%_80%]", large && "h-20 w-20 rounded-xl lg:h-36 lg:w-36")} />}
    <span className="min-w-0 flex-1 font-body leading-snug">
      <strong className={cn("block text-balance font-semibold text-brown-dark", large ? "font-display text-2xl font-normal leading-tight lg:text-5xl" : "text-base")}>{title}</strong>
      <span className={cn("block text-[15px] text-brown", large && "mt-1 text-base lg:mt-2 lg:text-xl")}>{text}</span>
    </span>
    <ArrowRight className={cn("h-5 w-5 shrink-0 text-gold-ink transition-transform group-hover:translate-x-1", large && "h-6 w-6 lg:h-8 lg:w-8")} aria-hidden="true" />
  </Link>
);

export default RowLink;
