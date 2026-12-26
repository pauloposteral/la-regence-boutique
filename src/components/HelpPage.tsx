import type { ReactNode } from "react";
import ColorBand from "@/components/ColorBand";
import HelpTiles from "@/components/HelpTiles";
import Deck, { type DeckPanel } from "@/components/layout/Deck";
import Layout from "@/components/layout/Layout";
import Pages from "@/components/layout/Pages";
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
  /** Two lines on the phone would push the answer down: a smaller letter keeps it in one. */
  longTitle?: boolean;
  intro?: ReactNode;
  photo?: string;
  photoClass?: string;
  /** Someone in the opening, on the computer. */
  person?: ReactNode;
  /** What the team reads first when the customer calls from this page. */
  message: string;
  /** Subjects side by side on the phone, one after the other on the computer. */
  panels?: readonly (Omit<DeckPanel, "place"> & { /** The computer already shows it at the side. */ phoneOnly?: boolean })[];
  /** Place of the panels on the computer. */
  computer?: string;
  /** One subject only. */
  children?: ReactNode;
  /** A long text: on the phone it turns in pages. */
  pages?: boolean;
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
 * One frame for all of them. On the phone the same content is one screen: subjects side by side, or a text that turns in pages.
 */
const HelpPage = ({ path, tone, title, longTitle, intro, photo, photoClass, person, message, panels, computer = "lg:flex lg:flex-col lg:gap-10", children, pages = false }: HelpPageProps) => (
  <Layout>
    <SEOHead {...seoFor(path)} url={absoluteUrl(path)} />
    <ColorBand tone={tone} title={title} longTitle={longTitle} photo={photo} photoClass={photoClass} person={person}>{intro}</ColorBand>
    <div className="mx-auto flex min-h-0 w-full max-w-[90rem] flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-[6vw] lg:px-[4.5vw] lg:pb-24 lg:pt-14">
      {panels
        ? <Deck label={title} computer={computer} panels={panels.map(({ phoneOnly, ...panel }) => ({ ...panel, place: phoneOnly ? "lg:hidden" : undefined, content: <div className="h-full px-4 pb-9 pt-4 lg:h-auto lg:p-0">{panel.content}</div> }))} />
        : pages ? <Pages label={title} className="lg:min-w-0">{children}</Pages> : <div className="min-h-0 min-w-0 flex-1 px-4 pt-4 lg:p-0">{children}</div>}
      <aside aria-label="Mais ajuda" className="hidden lg:block">
        <HelpTiles message={message} />
        <ul className="mt-5 divide-y divide-cream-500 border-y border-cream-500">
          {HELP_LINKS.filter((link) => link.to !== path).map((link) => <li key={link.to}><RowLink to={link.to} title={link.label} text={HINTS[link.to] ?? ""} /></li>)}
        </ul>
      </aside>
    </div>
  </Layout>
);

export default HelpPage;
