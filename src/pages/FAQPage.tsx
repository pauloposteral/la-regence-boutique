import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import QuestionList from "@/components/QuestionList";
import SEOHead from "@/components/SEOHead";
import { openTiao } from "@/components/tiao/tiaoDoor";
import { Button } from "@/components/ui/button";
import { FAQ_SECTIONS, faqJsonLd } from "@/lib/faq";
import { whatsappUrl } from "@/lib/storeInfo";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

const FAQPage = () => (
  <Layout>
    <SEOHead
      title="Perguntas frequentes"
      description="Frete, pagamento, moagem, trocas e clube de assinatura: as respostas da La Regence sobre a compra de café especial."
      jsonLd={faqJsonLd(FAQ_SECTIONS.flatMap((section) => section.items))}
    />
    <div className="mx-auto max-w-4xl px-5 pb-12 pt-6 lg:pb-24 lg:pt-16">
      <PageTitle title="Dúvidas">Toque na pergunta para ver a resposta. Se a sua não estiver aqui, o Tião responde na hora.</PageTitle>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Button size="lg" onClick={openTiao}>Perguntar ao Tião</Button>
        <Button asChild size="lg" variant="outline"><a href={whatsappUrl("Olá! Tenho uma dúvida sobre a loja.")} target="_blank" rel="noopener noreferrer"><MessageCircle /> Falar com a equipe</a></Button>
      </div>
      {FAQ_SECTIONS.map((section) => (
        <section key={section.title} className="mt-9 lg:mt-14">
          <h2 className="mb-3 font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">{section.title}</h2>
          <QuestionList questions={section.items} />
        </section>
      ))}
      <p className="mt-8 font-body text-base leading-snug text-brown">
        Veja também <Link to="/frete" className={linkClass}>frete e entrega</Link>, <Link to="/trocas" className={linkClass}>trocas e devoluções</Link> e <Link to="/rastreio" className={linkClass}>rastrear pedido</Link>.
      </p>
    </div>
  </Layout>
);

export default FAQPage;
