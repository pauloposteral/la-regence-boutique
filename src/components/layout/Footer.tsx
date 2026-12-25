import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE, whatsappUrl } from "@/lib/storeInfo";
import NewsletterFooter from "./NewsletterFooter";
import { HELP_LINKS, MAIN_LINKS, type StoreLink } from "./storeLinks";

const linkClass = "flex min-h-11 items-center font-body text-base text-brown underline-offset-4 hover:underline lg:min-h-9";

/** Closed on the phone, where the menu already leads everywhere; open on the computer. */
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-b border-cream-500 lg:border-0">
    <details className="group lg:hidden">
      <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between font-body text-base font-semibold text-brown-dark [&::-webkit-details-marker]:hidden">
        {title} <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="pb-3">{children}</ul>
    </details>
    <div className="hidden lg:block">
      <h2 className="mb-1 font-body text-base font-semibold text-brown-dark lg:text-base">{title}</h2>
      <ul>{children}</ul>
    </div>
  </section>
);

const Links = ({ links }: { links: readonly StoreLink[] }) => (
  <>{links.map((link) => <li key={link.to}><Link to={link.to} className={linkClass}>{link.label}</Link></li>)}</>
);

const Footer = () => (
  <footer className="border-t border-cream-500 bg-cream-200">
    <div className="mx-auto max-w-[90rem] px-5 pb-8 pt-8 lg:px-[4.5vw] lg:pb-10 lg:pt-14">
      <div className="lg:grid lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] lg:gap-12">
        <NewsletterFooter />
        <div className="mt-6 border-t border-cream-500 lg:contents">
          <Group title="Loja"><Links links={MAIN_LINKS} /></Group>
          <Group title="Ajuda"><Links links={HELP_LINKS} /></Group>
          <Group title="Contato">
            <li><a href={whatsappUrl("Oi! Vim da loja virtual da La Regence.")} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp {STORE.phoneDisplay}</a></li>
            <li><a href={`mailto:${STORE.email}`} className={linkClass}>{STORE.email}</a></li>
            <li><a href={STORE.instagramUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Instagram {STORE.instagramHandle}</a></li>
            <li><a href={CAFETERIA_ORDER_URL} className={linkClass}>Pedir na cafeteria</a></li>
          </Group>
        </div>
      </div>
      <div className="mt-6 space-y-1 font-body text-sm leading-relaxed text-muted-foreground lg:mt-12 lg:flex lg:flex-wrap lg:gap-x-8 lg:space-y-0 lg:border-t lg:border-cream-500 lg:pr-24 lg:pt-5">
        <p>{STORE.legalName}, CNPJ {STORE.cnpj}</p>
        <p>{STORE.addressLine}, {STORE.city}, {STORE.state}</p>
        <p>Cartão e Pix, pagamento processado pela Stripe</p>
        <p className="flex gap-6">
          <Link to="/politica-privacidade" className="inline-flex min-h-11 items-center underline underline-offset-4 lg:min-h-0">Privacidade</Link>
          <Link to="/termos" className="inline-flex min-h-11 items-center underline underline-offset-4 lg:min-h-0">Termos</Link>
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
