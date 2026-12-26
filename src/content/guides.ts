/** A guide kept with the code. An article published in the admin with the same address takes its place. */
export interface Guide {
  slug: string;
  titulo: string;
  resumo: string;
  /** Marks of the admin editor, plus tables: `| a | b |`, the first line being the head. */
  conteudo: string;
  imagem_url: string;
  created_at: string;
  updated_at: string;
  seo: { title: string; description: string; image: string; imageAlt: string };
}

const DAY = "2026-12-25T12:00:00-03:00";

export const GUIDES: readonly Guide[] = [
  {
    slug: "cafe-gourmet-ou-especial",
    titulo: "Café gourmet, tradicional ou especial: qual é a diferença",
    resumo: "Cada palavra do pacote vem de uma régua. Veja quem dá a nota e o que muda na xícara.",
    imagem_url: "/images/loja/xicara-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Café gourmet e especial: qual a diferença",
      description: "Tradicional, extraforte, superior, gourmet e especial: quem dá a nota de cada café, em tabela, e o que olhar no pacote antes de comprar.",
      image: "/og/guia-gourmet-v2.jpg", imageAlt: "Xícara branca de café preto sobre fundo laranja",
    },
    conteudo: `
## São duas réguas, não uma

Tradicional, extraforte, superior e gourmet são categorias da ABIC, a associação da indústria do café. Provadores experimentam o café já torrado e dão uma nota de 0 a 10.

Especial vem de outra régua, a da SCA, a associação de cafés especiais. Ela avalia o grão em até 100 pontos, e a partir de 80 o café é especial.

| Categoria | Nota | Na xícara |
| Tradicional e extraforte | ABIC: 4,5 a 5,9 | Amargor à frente, torra em geral escura |
| Superior | ABIC: 6,0 a 7,2 | Mais equilíbrio, menos amargor |
| Gourmet | ABIC: 7,3 a 10 | Aroma marcado e doçura |
| Especial | SCA: 80 a 100 | Doçura, acidez e notas da origem |

## O que olhar no pacote

- **Origem:** cidade ou região de quem plantou. Quanto mais exata, melhor.
- **Torra:** clara, média ou escura. A média guarda a doçura do grão.
- **Notas:** mel, caramelo, fruta. São o sabor do próprio grão, sem nada adicionado.
- **Data da torra:** café torrado há pouco tempo tem mais perfume.

## E os cafés da La Regence?

Os dois são especiais: só entram na torrefação lotes com mais de 80 pontos na escala da SCA.
`,
  },
  {
    slug: "cafeteira-italiana-como-usar",
    titulo: "Cafeteira italiana: como usar sem amargar",
    resumo: "Água até a válvula, fogo baixo e a hora certa de tirar. E como corrigir quando dá errado.",
    imagem_url: "/images/loja/cafeteira-italiana-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Cafeteira italiana: como usar sem amargar",
      description: "Passo a passo da cafeteira italiana: quanto de água e de café, qual moagem, o ponto de tirar do fogo e uma tabela para corrigir o sabor.",
      image: "/og/guia-italiana-v2.jpg", imageAlt: "Cafeteira italiana de alumínio com vapor sobre fundo laranja",
    },
    conteudo: `
## Passo a passo

1. Encha a base com água quente até a válvula, sem cobrir.
2. Encha o funil de café com moagem fina e nivele com o dedo, sem apertar.
3. Feche bem e leve ao fogo baixo, com a tampa aberta.
4. Quando o café começar a sair claro e a borbulhar, desligue.
5. Mexa antes de servir: o primeiro café que sobe é mais forte que o último.

## Se deu errado

| O que aconteceu | Por quê | O que fazer |
| Ficou amargo | Fogo alto ou passou do ponto | Fogo baixo e tire no primeiro borbulho |
| Ficou fraco | Pouco café ou moagem grossa | Encha o funil e peça moagem fina |
| Vazou pela rosca | Café na borda ou borracha gasta | Limpe a borda e troque a borracha |
| Quase não saiu café | Café apertado no funil | Só nivele, sem socar |

## Moagem e limpeza

A moagem é a fina, um pouco menos que a de espresso. Lave com água e seque tudo separado antes de guardar, para a borracha durar e não ficar cheiro.
`,
  },
  {
    slug: "prensa-francesa-como-usar",
    titulo: "Prensa francesa: como usar e quanto café pôr",
    resumo: "Moagem grossa, quatro minutos e a proporção certa para o tamanho da sua prensa.",
    imagem_url: "/images/loja/prensa-francesa-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Prensa francesa: como usar e a proporção",
      description: "Como fazer café na prensa francesa: moagem grossa, 4 minutos de infusão e uma tabela com a quantidade de café para cada volume de água.",
      image: "/og/guia-prensa-v2.jpg", imageAlt: "Prensa francesa cheia de café ao lado de uma xícara, sobre fundo verde",
    },
    conteudo: `
## Quanto café para quanta água

O nosso pacote pede 10 g de café para cada 100 ml de água, que dá uma xícara intensa. Se preferir mais leve, comece por 7 g.

| Água | Intenso | Mais leve |
| 200 ml | 20 g | 14 g |
| 350 ml | 35 g | 25 g |
| 600 ml | 60 g | 42 g |
| 1 litro | 100 g | 70 g |

## Passo a passo

1. Aqueça a prensa com água quente e jogue a água fora.
2. Ponha o café com moagem grossa, com textura de sal grosso.
3. Junte a água quente, sem ferver, e mexa uma vez.
4. Tampe com o êmbolo em cima e espere 4 minutos.
5. Baixe o êmbolo devagar e sirva todo o café na hora.

## Por que servir logo

O pó continua dentro da prensa, em contato com a água. Se o café fica ali, segue extraindo e amarga. O que sobrar vai para uma garrafa térmica.
`,
  },
  {
    slug: "cold-brew-como-fazer",
    titulo: "Cold brew: como fazer em casa",
    resumo: "Café de água fria, sem máquina: mistura à noite e está pronto de manhã.",
    imagem_url: "/images/loja/cold-brew-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Cold brew: como fazer em casa",
      description: "Receita de cold brew sem máquina: quanto de café por litro de água fria, quantas horas de geladeira e como servir puro, com leite ou com fruta.",
      image: "/og/guia-cold-brew-v2.jpg", imageAlt: "Copo de cold brew com gelo sobre fundo roxo escuro",
    },
    conteudo: `
## A receita

| Para | Café | Água fria | Geladeira |
| Beber puro, com gelo | 70 g | 1 litro | 12 a 18 horas |
| Misturar com leite ou tônica | 100 g | 1 litro | 12 a 18 horas |

1. Misture o café, com moagem grossa, e a água fria em um pote de vidro.
2. Mexa até molhar todo o pó, tampe e leve à geladeira.
3. Depois de 12 a 18 horas, passe em um filtro de papel ou em uma prensa francesa.
4. Guarde na geladeira, bem fechado, e tome em até 5 dias.

## Por que fica doce

A água fria tira menos amargor e menos acidez do grão que a água quente. O resultado é liso e adocicado, bom para quem quer deixar o açúcar de lado.

## Três jeitos de servir

- **Com leite:** metade concentrado, metade leite gelado.
- **Com tônica:** gelo, tônica e o concentrado por cima, devagar.
- **Com laranja:** um dedo de suco e uma fatia no copo.
`,
  },
  {
    slug: "cafe-arabica-e-robusta",
    titulo: "Café arábica e robusta: o que muda na xícara",
    resumo: "Duas plantas diferentes, com sabor, cafeína e lugar de crescer diferentes.",
    imagem_url: "/images/loja/ramo-de-cafe-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Café arábica e robusta: qual a diferença",
      description: "Arábica ou robusta (conilon)? Compare em tabela o sabor, a cafeína, onde cresce e para que serve cada um, e veja o que quer dizer 100% arábica.",
      image: "/og/guia-arabica-v2.jpg", imageAlt: "Ramo de café com frutos vermelhos e folhas verdes sobre fundo laranja",
    },
    conteudo: `
## Lado a lado

| | Arábica | Robusta ou conilon |
| Sabor | Mais doce, ácido e perfumado | Mais amargo e encorpado |
| Cafeína | Menos | Perto do dobro |
| Onde cresce | Lugares altos e amenos | Lugares quentes e baixos |
| No Brasil | Minas Gerais e São Paulo, entre outros | Espírito Santo e Rondônia, entre outros |
| Uso mais comum | Cafés especiais, coado e espresso | Solúvel e misturas |

## O que quer dizer 100% arábica

Que não há robusta na mistura. É um bom sinal, mas não basta: existe arábica comum e arábica especial. A diferença está no cuidado com a colheita, na seleção dos grãos e na torra.

## Robusta é sempre pior?

Não. Produtores de Rondônia e do Espírito Santo já colhem robustas e conilons especiais. Em pesquisa contada pela Revista Pesquisa Fapesp, alguns chegaram a 89 pontos de 100.

Na La Regence, o LR Mel e o LR Caramelo são 100% arábica.
`,
  },
  {
    slug: "torra-clara-media-ou-escura",
    titulo: "Torra clara, média ou escura: qual pedir",
    resumo: "O mesmo grão muda de cor e de sabor no torrador. Veja o que cada torra faz.",
    imagem_url: "/images/loja/verde-e-torrado-800.webp", created_at: DAY, updated_at: DAY,
    seo: {
      title: "Tipos de torra de café: clara, média, escura",
      description: "O que muda no sabor do café com a torra clara, média ou escura, em tabela, e por que a La Regence escolhe a torra média para os cafés da casa.",
      image: "/og/guia-torra-v2.jpg", imageAlt: "Café verde e café torrado lado a lado sobre fundo vermelho",
    },
    conteudo: `
## Do verde ao torrado

O café chega verde à torrefação, sem o cheiro que a gente conhece. É o calor que cria a cor, o perfume e o caramelo. No caminho, o grão perde água: cerca de 15% do peso fica no torrador.

| Torra | Cor | Na xícara | Combina com |
| Clara | Castanho claro | Mais acidez, flores e frutas | Coador e V60 |
| Média | Castanho | Doçura e equilíbrio | Coador, prensa e espresso |
| Escura | Quase preta, com brilho | Amargor e corpo | Café com leite |

## Torra escura tem mais cafeína?

Quase nada muda. O gosto mais forte vem do amargor da torra, e não de mais cafeína.

## Por que a nossa é média

A torra média preserva a doçura do grão sem deixar amargo. É a do LR Caramelo e a do LR Mel.
`,
  },
];
