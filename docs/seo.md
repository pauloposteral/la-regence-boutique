# SEO da loja

Cada endereço público tem uma entrada em `src/lib/seoPages.ts`: título, descrição, imagem de compartilhamento, texto curto e data da última mudança.
Dela saem três coisas, sempre iguais:

1. as etiquetas que o app coloca na página (`SEOHead`);
2. um arquivo HTML por endereço, gravado no build por `src/lib/build/seoPlugin.ts`, para o Google, o WhatsApp e os assistentes que não rodam JavaScript;
3. o `sitemap.xml`.

**Café, guia ou página nova:** acrescente a entrada e uma imagem JPEG de 1200×630 em `public/og`. Sem a entrada a página funciona, com os dados do cadastro, mas fica fora do sitemap e sem HTML próprio.

**Trocou o texto da página inicial na lista?** Atualize o bloco `seo:head` do `index.html`; o teste `seoHtml.test.ts` acusa a diferença.

`index.html` não tem canonical de propósito: ele também responde pelos endereços sem arquivo próprio (compra, conta, erro).

As imagens de `public/og` e os ícones do app usam o logo oficial, as fotos dos pacotes e a letra da casa.
