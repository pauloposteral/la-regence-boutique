import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import OfferTiles from "@/components/home/OfferTiles";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE, whatsappUrl } from "@/lib/storeInfo";
import { cn } from "@/lib/utils";
import { HELP_LINKS, MAIN_LINKS } from "./storeLinks";

interface StoreMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const outside = "flex min-h-12 items-center justify-between gap-1 rounded-2xl bg-white/10 px-3.5 font-body text-base font-medium leading-tight text-white transition-colors active:bg-white/20";

/** The index of the store on the phone, in one screen of the pack: the four places in poster letters, what is on sale and the help. */
const StoreMenu = ({ open, onOpenChange }: StoreMenuProps) => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const close = () => onOpenChange(false);
  // WHY: focus goes to the panel, not to the button that closes it, which would open with a ring around it.
  const focusPanel = (event: Event) => { event.preventDefault(); (event.currentTarget as HTMLElement).focus(); };
  const account = user
    ? [{ label: "Minha conta", to: "/conta" }, { label: "Favoritos", to: "/favoritos" }]
    : [{ label: "Entrar ou criar conta", to: "/auth" }];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" aria-describedby={undefined} onOpenAutoFocus={focusPanel} className="on-dark outline-none flex w-full max-w-none flex-col overflow-y-auto border-0 bg-plum px-5 pb-safe pt-3 text-cream-200 sm:max-w-md lg:hidden [&>button]:right-2.5 [&>button]:top-3 [&>button]:!bg-transparent [&>button]:text-label [&>button]:opacity-100 [&>button]:focus:ring-0 [&>button]:focus-visible:ring-2 [&>button]:focus-visible:ring-label [&>button]:focus-visible:ring-offset-0 [&>button>svg]:h-7 [&>button>svg]:w-7">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <nav aria-label="Páginas da loja" className="mt-4">
          <ul className="divide-y divide-white/10">
            {MAIN_LINKS.map((link) => {
              const here = pathname === link.to || pathname.startsWith(`${link.to}/`);
              return (
                <li key={link.to}>
                  <Link to={link.to} onClick={close} aria-current={here ? "page" : undefined} className={cn("type-page flex min-h-[clamp(2.75rem,6.9svh,4.6rem)] items-center !text-[clamp(1.9rem,5svh,3.1rem)] !leading-none transition-colors active:text-marigold", here ? "text-marigold" : "text-label")}>{link.label}</Link>
                </li>
              );
            })}
          </ul>
          {/* A coffee opens its purchase and the club its page: either way the menu is done. */}
          <div onClick={close}><OfferTiles className="-mx-5 mt-[clamp(0.5rem,2svh,1.25rem)] h-[clamp(7.75rem,18.4svh,11rem)] px-5" /></div>
          <ul className="mt-[clamp(0.25rem,1.5svh,1.25rem)] grid grid-cols-2 gap-x-4">
            {[...account, ...HELP_LINKS].map((link) => (
              <li key={link.to}><Link to={link.to} onClick={close} className="flex min-h-11 items-center font-body text-base leading-tight text-cream-200 min-[380px]:text-[17px]">{link.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto grid grid-cols-[1.3fr_1fr] gap-2 pt-2">
          <a href={CAFETERIA_ORDER_URL} className={outside}>Pedir na cafeteria <ArrowUpRight className="h-5 w-5 shrink-0 text-marigold" aria-hidden="true" /></a>
          <a href={whatsappUrl("Oi! Vim da loja virtual da La Regence.")} target="_blank" rel="noopener noreferrer" className={outside}>WhatsApp <ArrowUpRight className="h-5 w-5 shrink-0 text-marigold" aria-hidden="true" /></a>
        </div>
        {/* WHY here: the phone has no foot, and who sells on the internet has to say who it is and where (Decreto 7.962/2013). */}
        <p className="py-2 font-body text-[0.8125rem] leading-snug text-cream-400">
          {STORE.legalName}, CNPJ {STORE.cnpj}. {STORE.addressLine}, {STORE.city}, {STORE.state}.{" "}
          <Link to="/politica-privacidade" onClick={close} className="underline underline-offset-2">Privacidade</Link> e <Link to="/termos" onClick={close} className="underline underline-offset-2">termos</Link>
        </p>
      </SheetContent>
    </Sheet>
  );
};

export default StoreMenu;
