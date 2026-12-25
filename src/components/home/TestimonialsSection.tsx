/** Words of people who drank or grew these coffees. No stars here: ratings live in the product reviews. */
const QUOTES = [
  { name: "Maycon Mazotti", role: "Barista, sobre o LR Cacau", text: "Café muito doce, acidez bem baixa, com corpo equilibrado. Um dos melhores cafés especiais que já provei. As notas de cacau são evidentes desde o aroma." },
  { name: "Vitor Benhosi", role: "Barista, sobre o LR Mel", text: "Um café equilibrado, com acidez e doçura na medida certa. Perfeito para quem aprecia um café especial com personalidade e complexidade sensorial." },
  { name: "Alba Lopes", role: "Produtora, Fazenda da Serra, Campestre, MG", text: "Esta foi nossa melhor safra da história. Os grãos cultivados na altitude de 1370m em Campestre-MG resultaram em um café excepcional, com notas frutadas intensas." },
];

const TestimonialsSection = () => (
  <section className="bg-cream-200 py-16 lg:py-24">
    <div className="container mx-auto px-5 lg:px-8">
      <h2 className="font-display text-3xl font-semibold text-brown-dark lg:text-4xl">De quem vive de café</h2>
      <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-3 lg:gap-12">
        {QUOTES.map((quote) => (
          <figure key={quote.name} className="flex flex-col">
            <blockquote className="font-display text-xl italic leading-relaxed text-brown-dark">“{quote.text}”</blockquote>
            <figcaption className="mt-4 font-body text-sm text-muted-foreground">
              <strong className="block font-semibold text-brown-dark">{quote.name}</strong>
              {quote.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  </section>
);

export default TestimonialsSection;
