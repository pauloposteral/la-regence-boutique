import { CLUB_FROM_PRICE } from "./clubPlans";
import { formatBRL } from "./money";
import { STORE } from "./storeInfo";

export interface Question {
  q: string;
  a: string;
}

export const CLUB_QUESTIONS: Question[] = [
  { q: "Como funciona o Clube?", a: `Você escolhe quantos pacotes de 250 g quer por mês, a moagem e se prefere sempre o mesmo café ou uma surpresa. A cobrança é mensal, a partir de ${formatBRL(CLUB_FROM_PRICE)}, e o frete está incluído.` },
  { q: "Tem fidelidade?", a: "Não. Você cancela quando quiser, na sua conta, e não paga multa." },
  { q: "Quando o meu café sai?", a: "Em até 3 dias úteis depois do pagamento de cada mês. O código de rastreio chega no seu e-mail." },
  { q: "Posso trocar a moagem ou o endereço depois?", a: "Pode. Fale com a gente no WhatsApp antes do próximo envio." },
  { q: "Preciso criar uma conta?", a: "Sim. É pela conta que você acompanha os envios e cancela sem depender de ninguém." },
];

export const FAQ_SECTIONS: { title: string; items: Question[] }[] = [
  {
    title: "Pedido e pagamento",
    items: [
      { q: "Como posso pagar?", a: "Com cartão de crédito ou Pix. No Pix, os produtos têm 10% de desconto." },
      { q: "Como uso um cupom?", a: "Abra o carrinho, escreva o código no campo de cupom e toque em Aplicar." },
      { q: "Posso cancelar um pedido?", a: "Pode, enquanto ele não foi enviado. Abra o pedido em Minha conta e toque em Cancelar, ou fale com a gente no WhatsApp." },
      { q: "Preciso ter conta para comprar?", a: "Não. A conta só é necessária para assinar o Clube, e ajuda a acompanhar seus pedidos." },
    ],
  },
  {
    title: "Entrega",
    items: [
      { q: "Quanto custa o frete?", a: "O valor aparece na página do café e no fechamento do pedido, com o prazo de cada transportadora. Basta o CEP." },
      { q: "Quando o frete é grátis?", a: "Nas compras a partir de R$ 100 para o estado de São Paulo e a partir de R$ 150 para o resto do Brasil. No Clube, o frete está sempre incluído." },
      { q: "Vocês entregam em todo o Brasil?", a: "Sim, pelos Correios e por transportadoras parceiras." },
      { q: "Como acompanho a entrega?", a: "O código de rastreio chega no seu e-mail quando o pacote sai. Você também pode consultar na página Rastrear pedido." },
    ],
  },
  {
    title: "Café",
    items: [
      { q: "Qual moagem eu escolho?", a: "Grossa para prensa francesa, média para coador e V60, fina para cafeteira italiana e espresso. Se você tem moedor, peça em grãos." },
      { q: "Como guardo o café?", a: "No próprio pacote, bem fechado, em lugar seco e longe da luz. Evite a geladeira. Depois de aberto, o melhor é tomar em até 30 dias." },
      { q: "O que é café especial?", a: "É o café que recebe 80 pontos ou mais na avaliação da SCA, a associação que classifica cafés no mundo." },
    ],
  },
  { title: "Clube de assinatura", items: CLUB_QUESTIONS },
  {
    title: "Trocas e devoluções",
    items: [
      { q: "Posso desistir da compra?", a: "Pode, em até 7 dias depois de receber. Veja como fazer na página Trocas e devoluções." },
      { q: "O produto chegou danificado. E agora?", a: `Mande uma foto pelo WhatsApp ${STORE.phoneDisplay} ou para ${STORE.email} e a gente resolve com você.` },
    ],
  },
];

export function faqJsonLd(questions: readonly Question[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
