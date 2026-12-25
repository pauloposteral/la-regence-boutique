import { Link } from "react-router-dom";
import AlbumFrame from "@/components/album/AlbumFrame";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { CAFETERIA_ORDER_URL } from "@/lib/cafeteria";
import { STORE } from "@/lib/storeInfo";

const MILESTONES = [
  { year: "2005", text: "Paulo Posteral faz o primeiro curso de barista." },
  { year: "2006", text: "O Café La Regence abre as portas em Andradina, no interior de São Paulo." },
  { year: "2022", text: "A casa passa a torrar o próprio café e abre a Escola de Baristas La Regence." },
];

const STEPS = [
  { title: "Escolha do grão", text: "Só entram lotes com mais de 80 pontos na escala da SCA, a associação que avalia cafés especiais." },
  { title: "Torra", text: "Cada lote tem o seu ponto. A torra média preserva a doçura do grão sem deixar amargo." },
  { title: "Moagem", text: "Em grãos ou moído para o seu preparo, na hora de separar o pedido." },
  { title: "Envio", text: "O pacote tem válvula, que protege o aroma, e o código de rastreio vai para o seu e-mail." },
];

const QUOTES = [
  { name: "Vitor Benhosi", role: "barista, sobre o LR Mel", text: "Um café equilibrado, com acidez e doçura na medida certa." },
  { name: "Alba Lopes", role: "produtora em Campestre, MG", text: "Esta foi nossa melhor safra da história." },
];

const headingClass = "mt-10 font-display text-[2rem] leading-tight text-brown-dark lg:mt-16 lg:text-5xl";

const SobrePage = () => (
  <Layout overPhoto>
    <SEOHead
      title="Nossa história"
      description={`Conheça a La Regence: cafeteria aberta em ${STORE.foundedYear} em Andradina, SP, com torrefação própria de cafés especiais e escola de baristas.`}
    />
    <AlbumFrame photo={<AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" eager className="object-[50%_18%]" />}>
      <h1 className="font-display text-[clamp(2.5rem,11.5vw,4rem)] leading-[0.98] text-brown-dark lg:text-[clamp(3.25rem,5vw,5.5rem)]">Uma cafeteria que aprendeu a torrar</h1>
      <p className="mt-3 max-w-[44ch] font-body text-lg leading-snug text-brown lg:mt-6 lg:text-xl">Hoje a gente escolhe o grão, torra, serve no balcão em Andradina e manda para a sua casa.</p>

      <ol className="mt-7 divide-y divide-cream-500 border-y border-cream-500 lg:mt-10">
        {MILESTONES.map((item) => (
          <li key={item.year} className="grid grid-cols-[4.75rem_1fr] items-baseline gap-3 py-4 lg:grid-cols-[7rem_1fr]">
            <span className="font-display text-3xl tabular-nums text-gold-ink lg:text-4xl">{item.year}</span>
            <span className="font-body text-base leading-snug text-brown lg:text-lg">{item.text}</span>
          </li>
        ))}
      </ol>

      <h2 className={headingClass}>Do lote ao seu pacote</h2>
      <ol className="mt-3 divide-y divide-cream-500 lg:mt-5">
        {STEPS.map((step) => (
          <li key={step.title} className="py-3.5 font-body text-base leading-snug text-brown lg:text-lg"><strong className="block font-semibold text-brown-dark">{step.title}</strong>{step.text}</li>
        ))}
      </ol>

      <h2 className={headingClass}>De quem vive de café</h2>
      <div className="mt-3 divide-y divide-cream-500 lg:mt-5">
        {QUOTES.map((quote) => (
          <figure key={quote.name} className="py-4">
            <blockquote className="font-display text-2xl leading-snug text-brown-dark">“{quote.text}”</blockquote>
            <figcaption className="mt-1.5 font-body text-[15px] text-muted-foreground">{quote.name}, {quote.role}</figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
        <Button asChild size="lg"><Link to="/cafes">Ver os cafés</Link></Button>
        <Button asChild size="lg" variant="outline"><a href={CAFETERIA_ORDER_URL}>Pedir na cafeteria</a></Button>
      </div>
    </AlbumFrame>
  </Layout>
);

export default SobrePage;
