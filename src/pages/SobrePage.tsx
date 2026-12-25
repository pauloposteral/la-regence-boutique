import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE } from "@/lib/storeInfo";

const MILESTONES = [
  { year: "2005", title: "O primeiro curso", text: "Paulo Posteral faz o primeiro curso de barista." },
  { year: "2006", title: "As portas se abrem", text: "Nasce o Café La Regence, em Andradina, no interior de São Paulo." },
  { year: "2022", title: "Torrefação e escola", text: "A casa passa a torrar o próprio café e abre a Escola de Baristas La Regence." },
];

const STEPS = [
  { title: "Escolha do grão", text: "Só entram lotes com pontuação acima de 80 na escala da SCA, a associação que avalia cafés especiais." },
  { title: "Torra", text: "Cada lote tem o seu ponto. A torra média preserva a doçura do grão sem deixar amargo." },
  { title: "Moagem", text: "Em grãos ou moído para o seu método, na hora de separar o pedido." },
  { title: "Envio", text: "Pacote com válvula, que protege o aroma, e código de rastreio no seu e-mail." },
];

const SobrePage = () => (
  <Layout>
    <SEOHead
      title="Nossa história"
      description={`Conheça a La Regence: cafeteria aberta em ${STORE.foundedYear} em Andradina, SP, com torrefação própria de cafés especiais e escola de baristas.`}
    />

    <section className="bg-brown-deep text-cream-100">
      <div className="container mx-auto grid items-center gap-10 px-5 py-12 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:px-8 lg:py-20">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-[1.1] text-white lg:text-6xl">Uma cafeteria que aprendeu a torrar</h1>
          <p className="mt-5 max-w-prose font-body text-base leading-relaxed text-cream-300 lg:text-lg">
            A La Regence nasceu cafeteria, em Andradina, no interior de São Paulo. Em 2022 passou a torrar o próprio café.
            Hoje a gente escolhe o grão, torra, serve no balcão e manda para a sua casa.
          </p>
        </div>
        <img
          src="/images/loja/torrefacao-800.webp"
          srcSet="/images/loja/torrefacao-480.webp 480w, /images/loja/torrefacao-800.webp 800w, /images/loja/torrefacao-1200.webp 1200w"
          sizes="(max-width: 1024px) 100vw, 42vw"
          width={800}
          height={1000}
          alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence"
          className="aspect-[4/5] w-full rounded-2xl object-cover object-top lg:aspect-square"
        />
      </div>
    </section>

    <section className="bg-background py-16 lg:py-24">
      <div className="container mx-auto grid gap-10 px-5 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:px-8">
        <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">O caminho até aqui</h2>
        <ol className="divide-y divide-cream-500 border-y border-cream-500">
          {MILESTONES.map((item) => (
            <li key={item.year} className="grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[6rem_1fr]">
              <span className="font-display text-3xl font-semibold text-gold-ink">{item.year}</span>
              <div>
                <h3 className="font-display text-xl font-semibold text-brown-dark lg:text-xl">{item.title}</h3>
                <p className="mt-1 font-body text-base leading-relaxed text-brown">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="bg-cream-200 py-16 lg:py-24">
      <div className="container mx-auto px-5 lg:px-8">
        <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Do lote ao seu pacote</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t-2 border-gold pt-4">
              <h3 className="font-display text-xl font-semibold text-brown-dark lg:text-xl">{i + 1}. {step.title}</h3>
              <p className="mt-2 font-body text-[15px] leading-relaxed text-brown">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="bg-background py-16 text-center lg:py-20">
      <div className="container mx-auto max-w-xl px-5">
        <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">Prove em casa ou no balcão</h2>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="min-h-[3.25rem] bg-gold px-7 text-base font-semibold text-brown-deep hover:bg-gold-light">
            <Link to="/cafes">Ver os cafés <ArrowRight /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="min-h-[3.25rem] px-7 text-base"><a href={CAFETERIA_ORDER_URL}>Pedir na cafeteria</a></Button>
        </div>
      </div>
    </section>
  </Layout>
);

export default SobrePage;
