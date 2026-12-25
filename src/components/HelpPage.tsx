import type { ReactNode } from "react";
import ColorBand from "@/components/ColorBand";
import HelpTiles from "@/components/HelpTiles";
import Layout from "@/components/layout/Layout";
import { HELP_LINKS } from "@/components/layout/storeLinks";
import RowLink from "@/components/RowLink";
import SEOHead from "@/components/SEOHead";
import { seoFor } from "@/lib/seoPages";
import { absoluteUrl } from "@/lib/storeInfo";
import type { Tone } from "@/lib/tones";

interface HelpPageProps {
  /** Address of the page in `SEO_PAGES`; also the one left out of the links at the side. */
  path: string;
  tone: Tone;
  title: string;
  intro?: ReactNode;
  photo?: string;
  photoClass?: string;
  /** What the team reads first when the customer calls from this page. */
  message: string;
  children: ReactNode;
}

const HINTS: Record<string, string> = {
  "/rastreio": "Com o código do e-mail",
  "/frete": "Quando é grátis e como sai",
  "/trocas": "7 dias para desistir",
  "/faq": "Compra, café e clube",
  "/contato": "WhatsApp, e-mail e endereço",
};

/**
 * Every page of help: the opening in one color of the pack, the answer at the left and, at the side, who to ask and where else to look.
 * One frame for all of them, so the text always starts under the first letter of the menu.
 */
const HelpPage = ({ path, tone, title, intro, photo, photoClass, message, children }: HelpPageProps) => (
  <Layout>
    <SEOHead {...seoFor(path)} url={absoluteUrl(path)} />
    <ColorBand tone={tone} title={title} photo={photo} photoClass={photoClass}>{intro}</ColorBand>
    <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 lg:grid lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-[6vw] lg:px-[4.5vw] lg:pb-24 lg:pt-14">
      <div className="min-w-0">{children}</div>
      <aside aria-label="Mais ajuda" className="mt-10 lg:mt-0">
        <HelpTiles message={message} />
        {/* WHY only on the computer: on the phone the foot of the page brings the same links. */}
        <ul className="mt-5 hidden divide-y divide-cream-500 border-y border-cream-500 lg:block">
          {HELP_LINKS.filter((link) => link.to !== path).map((link) => <li key={link.to}><RowLink to={link.to} title={link.label} text={HINTS[link.to] ?? ""} /></li>)}
        </ul>
      </aside>
    </div>
  </Layout>
);

export default HelpPage;
