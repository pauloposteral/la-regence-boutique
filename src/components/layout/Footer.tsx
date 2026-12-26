import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE, whatsappUrl } from "@/lib/storeInfo";
import NewsletterFooter from "./NewsletterFooter";
import { HELP_LINKS, MAIN_LINKS, type StoreLink } from "./storeLinks";

const linkClass = "flex min-h-9 items-center font-body text-base text-cream-200 underline-offset-4 hover:text-label hover:underline";

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-1 font-body text-base font-semibold text-label">{title}</h2>
    <ul>{children}</ul>
  </section>
);

const Links = ({ links }: { links: readonly StoreLink[] }) => (
  <>{links.map((link) => <li key={link.to}><Link to={link.to} className={linkClass}>{link.label}</Link></li>)}</>
);

/** The foot of the page on the computer. On the phone each page is one screen, and these addresses are in the menu. */
const Footer = () => (
  <footer className="stamp-head on-dark bg-plum text-cream-200">
    <div className="mx-auto max-w-[90rem] px-[4.5vw] pb-10 pt-16">
      <div className="grid grid-cols-[1.6fr_1fr_1fr_1.3fr] gap-12">
        <NewsletterFooter />
        <Group title="Loja"><Links links={MAIN_LINKS} /></Group>
        <Group title="Ajuda"><Links links={HELP_LINKS} /></Group>
        <Group title="Contato">
          <li><a href={whatsappUrl("Oi! Vim da loja virtual da La Regence.")} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp {STORE.phoneDisplay}</a></li>
          <li><a href={`mailto:${STORE.email}`} className={linkClass}>{STORE.email}</a></li>
          <li><a href={STORE.instagramUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Instagram {STORE.instagramHandle}</a></li>
          <li><a href={CAFETERIA_ORDER_URL} className={linkClass}>Pedir na cafeteria</a></li>
        </Group>
      </div>
      <div className="mt-12 flex flex-wrap gap-x-8 border-t border-white/15 pr-24 pt-5 font-body text-sm leading-relaxed text-cream-500">
        <p>{STORE.legalName}, CNPJ {STORE.cnpj}</p>
        <p>{STORE.addressLine}, {STORE.city}, {STORE.state}</p>
        <p>Cartão e Pix, pagamento processado pela Stripe</p>
        <p className="flex gap-6">
          <Link to="/politica-privacidade" className="underline underline-offset-4">Privacidade</Link>
          <Link to="/termos" className="underline underline-offset-4">Termos</Link>
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
