import { useState } from "react";
import { Link } from "react-router-dom";
import HelpTiles from "@/components/HelpTiles";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import QuestionList from "@/components/QuestionList";
import SEOHead from "@/components/SEOHead";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { FAQ_SECTIONS } from "@/lib/faq";
import { seoFor } from "@/lib/seoPages";
import { cn } from "@/lib/utils";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

/** Same order as `FAQ_SECTIONS`. */
const SUBJECTS: { icon: StoreIconName; label: string }[] = [
  { icon: "cartao", label: "Compra" },
  { icon: "entrega", label: "Entrega" },
  { icon: "xicara", label: "Café" },
  { icon: "todo-mes", label: "Clube" },
  { icon: "caixa", label: "Trocas" },
];

const FAQPage = () => {
  const [current, setCurrent] = useState(0);
  return (
    <Layout>
      <SEOHead {...seoFor("/faq")} />
      <div className="mx-auto max-w-4xl px-5 pb-10 pt-6 lg:pb-20 lg:pt-14">
        <PageTitle title="Dúvidas" />
        <div role="group" aria-label="Escolha o assunto" className="mt-4 grid grid-cols-5 lg:mt-8 lg:gap-3">
          {FAQ_SECTIONS.map((section, index) => (
            <button key={section.title} type="button" aria-pressed={index === current} onClick={() => setCurrent(index)}
              className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border-b-2 py-2 font-body text-[0.875rem] leading-tight transition-colors lg:text-lg", index === current ? "border-gold-ink bg-cream-300 font-semibold text-brown-dark" : "border-transparent text-brown hover:bg-cream-200")}>
              <StoreIcon name={SUBJECTS[index]?.icon ?? "guia"} className="h-12 w-12 lg:h-20 lg:w-20" /> {SUBJECTS[index]?.label ?? section.title}
            </button>
          ))}
        </div>
        {/* WHY hidden and not removed: every answer stays in the page for search engines. */}
        {FAQ_SECTIONS.map((section, index) => (
          <section key={section.title} hidden={index !== current} className="mt-5 lg:mt-9">
            <h2 className="mb-3 font-display text-[1.75rem] leading-tight text-brown-dark lg:text-4xl">{section.title}</h2>
            <QuestionList questions={section.items} />
          </section>
        ))}
        <HelpTiles message="Olá! Tenho uma dúvida sobre a loja." className="mt-6 lg:mt-10" />
        <p className="mt-6 font-body text-base leading-snug text-brown">
          Veja também <Link to="/frete" className={linkClass}>frete e entrega</Link>, <Link to="/trocas" className={linkClass}>trocas e devoluções</Link> e <Link to="/rastreio" className={linkClass}>rastrear pedido</Link>.
        </p>
      </div>
    </Layout>
  );
};

export default FAQPage;
