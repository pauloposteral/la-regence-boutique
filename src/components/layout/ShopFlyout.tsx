import * as Menu from "@radix-ui/react-navigation-menu";
import { Link, useLocation } from "react-router-dom";
import OfferTiles from "@/components/home/OfferTiles";
import { cn } from "@/lib/utils";
import { MAIN_LINKS, type StoreLink } from "./storeLinks";

/** The pages of the store on the computer. Resting on "Cafés" brings the coffees and the club, one touch from buying. */
const ShopFlyout = () => {
  const { pathname } = useLocation();
  const page = ({ to, label }: StoreLink) => {
    const here = pathname === to || pathname.startsWith(`${to}/`);
    return <Link to={to} aria-current={here ? "page" : undefined} className={cn("block whitespace-nowrap border-b-2 py-2 font-body text-[17px] font-medium text-cream-200 transition-colors hover:border-marigold hover:text-white data-[state=open]:border-marigold", here ? "border-marigold text-white" : "border-transparent")}>{label}</Link>;
  };
  return (
  <Menu.Root aria-label="Loja" delayDuration={120} className="relative hidden lg:block">
    <Menu.List className="flex items-center gap-6 xl:gap-9">
      {MAIN_LINKS.map((link) => (
        <Menu.Item key={link.to}>
          {link.to === "/cafes" ? (
            <>
              <Menu.Trigger asChild>{page(link)}</Menu.Trigger>
              <Menu.Content className="absolute -left-5 top-full pt-6 duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2 motion-reduce:animate-none">
                <div className="rounded-3xl bg-plum p-4 shadow-[0_24px_60px_-20px_hsl(var(--scrim)/0.8)] ring-1 ring-white/15">
                  <OfferTiles className="h-[17rem] w-max" />
                </div>
              </Menu.Content>
            </>
          ) : (
            <Menu.Link asChild>{page(link)}</Menu.Link>
          )}
        </Menu.Item>
      ))}
    </Menu.List>
  </Menu.Root>
  );
};

export default ShopFlyout;
