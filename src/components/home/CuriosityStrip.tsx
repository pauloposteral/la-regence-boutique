/** Paulo, 25/09/2026: short facts about coffee passing right under the film. */
const FACTS = [
  "Café recém-torrado solta gás por vários dias",
  "Boa parte do sabor vem do aroma",
  "Moer na hora guarda o perfume do café",
  "Torra clara mostra mais a origem do grão",
  "Café especial começa em 80 pontos",
  "10 g de café para cada 100 ml de água",
];

const CuriosityStrip = () => (
  <section aria-label="Curiosidades sobre café" className="overflow-hidden bg-brown-deep text-cream-200">
    <div className="flex h-[3.25rem] w-max animate-marquee items-center hover:[animation-play-state:paused] lg:h-16">
      {[false, true].map((copy) => (
        <ul key={String(copy)} aria-hidden={copy} className="flex shrink-0 items-center">
          {FACTS.map((fact) => (
            <li key={fact} className="flex shrink-0 items-center gap-6 pr-6 font-body text-[15px] lg:gap-10 lg:pr-10 lg:text-lg">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" /> {fact}
            </li>
          ))}
        </ul>
      ))}
    </div>
  </section>
);

export default CuriosityStrip;
