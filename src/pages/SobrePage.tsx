import AlbumPhoto from "@/components/album/AlbumPhoto";
import OfferTiles from "@/components/home/OfferTiles";
import Deck from "@/components/layout/Deck";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import StoreIcon, { type StoreIconName } from "@/components/StoreIcon";
import { seoFor } from "@/lib/seoPages";
import { cn } from "@/lib/utils";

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

const pad = "px-4 pb-9 pt-4 lg:p-0";

const SobrePage = () => (
  <Layout>
    <SEOHead {...seoFor("/sobre")} />
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
      <div className="relative hidden overflow-hidden bg-photo lg:sticky lg:top-[var(--header)] lg:block lg:h-[calc(100dvh-var(--header))]">
        <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="Paulo Posteral confere os grãos recém-torrados na torrefação La Regence" eager className="object-[50%_18%]" />
      </div>
      <Deck
        label="Nossa história" tone="plum" computer="lg:block lg:space-y-16 lg:px-[4.5vw] lg:pb-24 lg:pt-14"
        panels={[
          {
            id: "historia", label: "História",
            content: (
              <div className="flex h-full flex-col lg:block">
                <div className="relative isolate flex min-h-[10rem] flex-1 flex-col low:min-h-[8rem] mid:bg-brown-deep justify-end overflow-hidden px-4 pb-3 pt-3 lg:block lg:p-0">
                  <AlbumPhoto src="/images/loja/torrefacao-800.webp" alt="" eager className="-z-20 object-[50%_38%] mid:left-auto mid:aspect-[4/5] mid:w-auto mid:[mask-image:linear-gradient(to_right,transparent,black_30%)] lg:hidden" />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-gradient-to-t from-brown-deep via-brown-deep/75 to-transparent mid:hidden lg:hidden" />
                  <h1 className="type-page text-white max-lg:!text-[min(9.4vw,5.4svh)] mid:max-w-[70%] mid:!text-[min(8.4vw,5.2svh)] lg:!text-[5rem] lg:text-plum">Uma cafeteria que aprendeu a torrar</h1>
                  <p className="mt-1 max-w-[44ch] font-body text-base leading-snug text-cream-200 mid:max-w-[25ch] mid:text-[15px] low:hidden lg:mt-6 lg:text-xl lg:text-brown">A gente escolhe o grão, torra, serve em Andradina e manda para a sua casa.</p>
                </div>
                <ol className="shrink-0 divide-y divide-cream-500 px-4 pb-8 pt-1 lg:mt-10 lg:border-y lg:border-cream-500 lg:p-0">
                  {MILESTONES.map((item) => (
                    <li key={item.year} className="grid grid-cols-[4rem_1fr] items-baseline gap-3 py-2.5 low:py-1.5 lg:grid-cols-[7rem_1fr] lg:py-4">
                      <span className="type-sub tabular-nums text-cherry">{item.year}</span>
                      <span className="font-body text-[15px] leading-snug text-brown lg:text-lg">{item.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ),
          },
          {
            id: "do-lote-ao-pacote", label: "Do lote ao pacote", place: "bg-leaf-soft lg:rounded-3xl lg:p-8",
            content: (
              <section className={`flex h-full flex-col ${pad}`}>
                <h2 className="type-section hidden text-plum lg:block">Do lote ao seu pacote</h2>
                <ol className="grid flex-1 auto-rows-fr gap-2 mid:auto-rows-auto mid:content-between mid:gap-1 lg:mt-6 lg:auto-rows-auto lg:grid-cols-2 lg:gap-8">
                  {STEPS.map((step) => (
                    <li key={step.title} className="flex items-center gap-3 font-body text-[15px] leading-snug text-brown low:text-sm lg:block lg:text-lg">
                      <StoreIcon name={step.icon} className="h-[min(4.5rem,11svh)] w-[min(4.5rem,11svh)] mid:h-12 mid:w-12 lg:-ml-1 lg:h-24 lg:w-24" />
                      <span><strong className="type-name block font-normal text-plum lg:mt-1">{step.title}</strong>{step.text}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ),
          },
          {
            id: "quem-prova", label: "Quem prova",
            content: (
              <div className={`flex h-full flex-col justify-between gap-4 lg:block ${pad}`}>
                <div>
                  <h2 className="type-section hidden text-plum lg:block">De quem vive de café</h2>
                  <div className="grid gap-3 lg:mt-5">
                    {QUOTES.map((quote, index) => (
                      <figure key={quote.name} className={cn("rounded-3xl px-4 py-3 mid:py-2 lg:px-8 lg:py-7", index === 0 ? "bg-marigold text-plum" : "bg-cherry text-cream-100")}>
                        <blockquote className={cn("type-sub !leading-[1.2]", index === 0 ? "text-plum" : "text-label")}>“{quote.text}”</blockquote>
                        <figcaption className="mt-2 font-body text-[15px]">{quote.name}, {quote.role}</figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
                <OfferTiles className="h-[clamp(8.5rem,23.5svh,13rem)] shrink-0 mid:h-[8rem] low:hidden lg:mt-12 lg:h-[17rem] lg:auto-cols-fr" />
              </div>
            ),
          },
        ]}
      />
    </div>
  </Layout>
);

export default SobrePage;
