import { Instagram, Mail, MapPin, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE, whatsappUrl } from "@/lib/storeInfo";
import NewsletterFooter from "./NewsletterFooter";

const GROUPS = [
  {
    title: "Loja",
    links: [
      { label: "Cafés", to: "/cafes" },
      { label: "Clube de assinatura", to: "/assinatura" },
      { label: "Nossa história", to: "/sobre" },
      { label: "Blog", to: "/blog" },
    ],
  },
  {
    title: "Ajuda",
    links: [
      { label: "Rastrear pedido", to: "/rastreio" },
      { label: "Frete e prazos", to: "/frete" },
      { label: "Trocas e devoluções", to: "/trocas" },
      { label: "Perguntas frequentes", to: "/faq" },
      { label: "Fale conosco", to: "/contato" },
    ],
  },
];

const linkClass = "inline-flex min-h-11 items-center gap-2.5 font-body text-[15px] text-brown transition-colors hover:text-gold-ink hover:underline lg:min-h-9";

const Footer = () => (
  <footer className="cv-auto border-t border-cream-400 bg-cream-100">
    <div className="container mx-auto px-5 py-12 lg:px-8 lg:py-16">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1fr_1fr_1.4fr_1fr]">
        {GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="mb-2 font-display text-lg font-semibold text-brown-dark lg:text-lg">{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.to}><Link to={link.to} className={linkClass}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-2 font-display text-lg font-semibold text-brown-dark lg:text-lg">Contato</h2>
          <ul>
            <li><a href={whatsappUrl("Oi! Vim da loja virtual da La Regence.")} target="_blank" rel="noopener noreferrer" className={linkClass}><MessageCircle className="h-4 w-4 shrink-0 text-gold-ink" /> {STORE.phoneDisplay}</a></li>
            <li><a href={`mailto:${STORE.email}`} className={linkClass}><Mail className="h-4 w-4 shrink-0 text-gold-ink" /> {STORE.email}</a></li>
            <li><a href={STORE.instagramUrl} target="_blank" rel="noopener noreferrer" className={linkClass}><Instagram className="h-4 w-4 shrink-0 text-gold-ink" /> {STORE.instagramHandle}</a></li>
            <li className={`${linkClass} hover:text-brown hover:no-underline`}><MapPin className="h-4 w-4 shrink-0 text-gold-ink" /> {STORE.addressLine}, {STORE.city}, {STORE.state}</li>
          </ul>
        </div>
        <div className="col-span-2 flex items-center gap-5 lg:col-span-1 lg:flex-col lg:items-start">
          <img src="/images/logo-laregence-480.webp" alt="Café La Regence" width={112} height={97} className="h-auto w-28 shrink-0" loading="lazy" />
          <a href={CAFETERIA_ORDER_URL} className="font-body text-[15px] text-brown underline underline-offset-4 hover:text-gold-ink">Está em Andradina? Peça na cafeteria</a>
        </div>
      </div>

      <NewsletterFooter />

      <div className="mt-10 flex flex-col gap-3 border-t border-cream-400 pt-6 font-body text-sm text-muted-foreground lg:flex-row lg:items-center lg:justify-between lg:pr-24">
        <p>© {new Date().getFullYear()} {STORE.legalName}, CNPJ {STORE.cnpj}</p>
        <p>Pagamento por cartão ou Pix, processado pela Stripe</p>
        <p className="flex gap-5">
          <Link to="/politica-privacidade" className="hover:text-gold-ink hover:underline">Privacidade</Link>
          <Link to="/termos" className="hover:text-gold-ink hover:underline">Termos</Link>
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
