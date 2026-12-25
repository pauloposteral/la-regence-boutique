import { Link } from "react-router-dom";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { whatsappUrl } from "@/lib/storeInfo";
import { HELP_LINKS, MAIN_LINKS } from "./storeLinks";

const PLACE_ICONS: Record<string, StoreIconName> = { "/cafes": "pacote", "/assinatura": "todo-mes", "/sobre": "torrador", "/blog": "guia" };

interface StoreMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const outside = "flex min-h-12 items-center gap-3 font-body text-base font-medium text-brown-dark";

/** The index of the store on the phone: one screen, the four places first and the help after them. */
const StoreMenu = ({ open, onOpenChange }: StoreMenuProps) => {
  const { user } = useAuth();
  const close = () => onOpenChange(false);
  const account = user
    ? [{ label: "Minha conta", to: "/conta" }, { label: "Favoritos", to: "/favoritos" }]
    : [{ label: "Entrar ou criar conta", to: "/auth" }];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" aria-describedby={undefined} className="flex w-full max-w-none flex-col overflow-y-auto border-0 bg-background px-5 pb-safe pt-4 sm:max-w-md lg:hidden">
        <SheetTitle className="flex h-11 items-center font-display text-2xl text-brown-dark">Menu</SheetTitle>
        <nav aria-label="Páginas da loja" className="mt-2">
          <ul className="divide-y divide-cream-500 border-y border-cream-500">
            {MAIN_LINKS.map((link) => (
              <li key={link.to}><Link to={link.to} onClick={close} className="flex min-h-[4.25rem] items-center gap-4 font-display text-[1.75rem] leading-none text-brown-dark">{PLACE_ICONS[link.to] && <StoreIcon name={PLACE_ICONS[link.to]} className="h-14 w-14" />}{link.label}</Link></li>
            ))}
          </ul>
          <ul className="mt-4 grid grid-cols-2 gap-x-4">
            {[...account, ...HELP_LINKS].map((link) => (
              <li key={link.to}><Link to={link.to} onClick={close} className="flex min-h-11 items-center font-body text-base text-brown">{link.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto border-t border-cream-500 py-2">
          <a href={CAFETERIA_ORDER_URL} className={outside}><StoreIcon name="casa" className="h-10 w-10" /> Pedir na cafeteria em Andradina</a>
          <a href={whatsappUrl("Oi! Vim da loja virtual da La Regence.")} target="_blank" rel="noopener noreferrer" className={outside}><StoreIcon name="conversa" className="h-10 w-10" /> Falar com a equipe no WhatsApp</a>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default StoreMenu;
