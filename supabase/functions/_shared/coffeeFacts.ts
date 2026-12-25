/** Curiosities about coffee for the e-mails: one or two sentences each, all of them checked. */
export interface CoffeeFact {
  icon: "grao" | "xicara" | "torrador" | "caixa";
  text: string;
  /** Where to read more, always inside the store. */
  more?: { label: string; path: string };
}

export const COFFEE_FACTS = {
  fruta: { icon: "grao", text: "O café é uma fruta. O grão é a semente de um fruto vermelho e doce, chamado cereja, e quase sempre são dois por fruto.", more: { label: "Ver a planta do café", path: "/blog/cafe-arabica-e-robusta" } },
  gas: { icon: "torrador", text: "Café recém-torrado solta gás por vários dias. É por isso que o nosso pacote tem uma válvula: o gás sai e o ar não entra.", more: { label: "O que a torra faz com o grão", path: "/blog/torra-clara-media-ou-escura" } },
  peso: { icon: "torrador", text: "Na torra, o grão perde cerca de 15% do peso e cresce de tamanho. Sai do verde e chega ao castanho em poucos minutos.", more: { label: "Torra clara, média ou escura", path: "/blog/torra-clara-media-ou-escura" } },
  para: { icon: "caixa", text: "O café chegou ao Brasil pelo Pará, em 1727, trazido da Guiana Francesa por Francisco de Melo Palheta. Só muito depois foi para o Sudeste." },
  moer: { icon: "grao", text: "Boa parte do perfume se perde minutos depois de moer. Se você tem moedor, moa só a quantidade da vez.", more: { label: "Qual moagem usar", path: "/blog/moagem-guia-completo" } },
  aroma: { icon: "xicara", text: "Boa parte do sabor do café vem do aroma. Cheire antes do primeiro gole e tome sem pressa: ao esfriar, aparecem outras notas.", more: { label: "Métodos de preparo", path: "/blog/metodos-de-preparo" } },
  prensa: { icon: "xicara", text: "Na prensa francesa, quatro minutos bastam. Depois disso o pó continua na água e o café amarga: sirva tudo na hora.", more: { label: "Como usar a prensa francesa", path: "/blog/prensa-francesa-como-usar" } },
} as const satisfies Record<string, CoffeeFact>;
