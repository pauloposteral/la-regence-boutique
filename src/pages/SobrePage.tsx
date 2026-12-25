import AlbumFrame from "@/components/album/AlbumFrame";
import AlbumPhoto from "@/components/album/AlbumPhoto";
import OfferTiles from "@/components/home/OfferTiles";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { seoFor } from "@/lib/seoPages";

const MILESTONES = [
  { year: "2005", text: "Paulo Posteral faz o primeiro curso de barista." },
  { year: "2006", text: "O Café La Regence abre as portas em Andradina, no interior de São Paulo." },
  { year: "2022", text: "A casa passa a torrar o próprio café e abre a Escola de Baristas La Regence." },
];

const STEPS: { icon: StoreIconName; title: string; text: string }[] = [
  { icon: "grao", title: "Escolha do grão", text: "Só entram lotes com mais de 80 pontos na escala da SCA, a associação que avalia cafés especiais." },
  { icon: "torrador", title: "Torra", text: "Cada lote tem o seu ponto. A torra média preserva a doçura do grão sem deixar amargo." },
  { icon: "moido", title: "Moagem", text: "Em grãos ou moído para o seu preparo, na hora de separar o pedido." },
  { icon: "entrega", title: "Envio", text: "O pacote tem válvula, que protege o aroma, e o código de rastreio vai para o seu e-mail." },
];

const QUOTES = [
  { name: "Vitor Benhosi", role: "barista, sobre o LR Mel", text: "Um café equilibrado, com acidez e doçura na medida certa." },
  { name: "Alba Lopes", role: "produtora em Campestre, MG", text: "Esta foi nossa melhor safra da história." },
];

const headingClass = "type-section mt-10 text-plum lg:mt-16";

const SobrePage = () => (
  <Layout>
    <SEOHead {...seoFor("/sobre")} />
    <AlbumFrame photo={<AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" eager className="object-[50%_18%]" />}>
      <h1 className="type-page text-plum">Uma cafeteria que aprendeu a torrar</h1>
      <p className="mt-3 max-w-[44ch] font-body text-lg leading-snug text-brown lg:mt-6 lg:text-xl">Hoje a gente escolhe o grão, torra, serve no balcão em Andradina e manda para a sua casa.</p>

      <ol className="mt-7 divide-y divide-cream-500 border-y border-cream-500 lg:mt-10">
        {MILESTONES.map((item) => (
          <li key={item.year} className="grid grid-cols-[4.75rem_1fr] items-baseline gap-3 py-4 lg:grid-cols-[7rem_1fr]">
            <span className="type-sub tabular-nums text-cherry">{item.year}</span>
            <span className="font-body text-base leading-snug text-brown lg:text-lg">{item.text}</span>
          </li>
        ))}
      </ol>

      <section className="mt-9 rounded-3xl bg-leaf-soft px-4 pb-6 pt-6 lg:mt-14 lg:px-8 lg:pb-9 lg:pt-8">
      <h2 className="type-section text-plum">Do lote ao seu pacote</h2>
      <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 lg:mt-6 lg:gap-8">
        {STEPS.map((step) => (
          <li key={step.title} className="font-body text-[0.9375rem] leading-snug text-brown lg:text-lg">
            <StoreIcon name={step.icon} className="-ml-1 h-16 w-16 lg:h-24 lg:w-24" />
            <strong className="mt-1 block text-base font-semibold text-brown-dark lg:text-xl">{step.title}</strong>{step.text}
          </li>
        ))}
      </ol>
      </section>

      <h2 className={headingClass}>De quem vive de café</h2>
      <div className="mt-3 divide-y divide-cream-500 lg:mt-5">
        {QUOTES.map((quote) => (
          <figure key={quote.name} className="py-4">
            <blockquote className="type-name text-plum">“{quote.text}”</blockquote>
            <figcaption className="mt-1.5 font-body text-[15px] text-muted-foreground">{quote.name}, {quote.role}</figcaption>
          </figure>
        ))}
      </div>

      <OfferTiles className="mt-8 h-[11.25rem] lg:mt-12 lg:h-[17rem] lg:auto-cols-fr" />
    </AlbumFrame>
  </Layout>
);

export default SobrePage;
