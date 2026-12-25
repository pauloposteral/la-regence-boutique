import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import QuestionList from "@/components/QuestionList";
import SEOHead from "@/components/SEOHead";
import StoreBreadcrumb from "@/components/StoreBreadcrumb";
import TiaoPose from "@/components/tiao/TiaoPose";
import { Button } from "@/components/ui/button";
import { FAQ_SECTIONS, faqJsonLd } from "@/lib/faq";
import { whatsappUrl } from "@/lib/storeInfo";

const FAQPage = () => (
  <Layout>
    <SEOHead
      title="Perguntas frequentes"
      description="Frete, pagamento, moagem, trocas e clube de assinatura: as respostas da La Regence sobre a compra de café especial."
      jsonLd={faqJsonLd(FAQ_SECTIONS.flatMap((section) => section.items))}
    />
    <div className="container mx-auto max-w-4xl px-5 pb-20 lg:px-8">
      <StoreBreadcrumb current="Perguntas frequentes" />
      <h1 className="font-display text-4xl font-semibold text-brown-dark lg:text-6xl">Perguntas frequentes</h1>
      <div className="mt-10 space-y-12">
        {FAQ_SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="mb-4 font-display text-2xl font-semibold text-brown-dark lg:text-3xl">{section.title}</h2>
            <QuestionList questions={section.items} />
          </section>
        ))}
      </div>
      <div className="mt-14 flex flex-col items-center gap-5 rounded-2xl bg-cream-200 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
        <TiaoPose pose="ouvir" size={112} />
        <div className="flex-1">
          <p className="font-display text-2xl font-semibold text-brown-dark">Não achou a sua dúvida?</p>
          <p className="mt-1 font-body text-base text-brown">Mande uma mensagem que a equipe responde.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild className="min-h-12 bg-gold px-6 text-base font-semibold text-brown-deep hover:bg-gold-light"><a href={whatsappUrl("Olá! Tenho uma dúvida sobre a loja.")} target="_blank" rel="noopener noreferrer">WhatsApp</a></Button>
          <Button asChild variant="outline" className="min-h-12 px-6 text-base"><Link to="/contato">Contato</Link></Button>
        </div>
      </div>
    </div>
  </Layout>
);

export default FAQPage;
