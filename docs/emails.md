# E-mails da loja

Todos saem pela função `send-email`, com o visual em `supabase/functions/_shared/emailParts.ts` e os textos em `emailTemplates.ts`.

## O que cada e-mail tem

- Cabeçalho ameixa com o brasão original (`public/images/logo-laregence-email.png`, feito por `scripts/share/icons.py`), abertura em uma das cores do pacote e, quando ajuda, uma foto.
- Tabela no papel da etiqueta, a mesma da loja.
- Um bloco "Você sabia?" com uma curiosidade de `coffeeFacts.ts`.
- Versão em texto, resposta para contato@cafelaregence.com.br e nada que dependa de imagem para ser entendido.

## Novidades da torrefação

1. Quem se inscreve no rodapé recebe o pedido de confirmação (`newsletter_confirm`).
2. Ao confirmar, recebe as boas-vindas (`newsletter_welcome`). Abrir o link de novo não manda outra vez.
3. A edição do mês sai do painel, em **Novidades**: escolher a edição, mandar um teste para si e depois enviar. Vai de 25 em 25, só para quem confirmou
   e não saiu, e nunca duas vezes para a mesma pessoa (`notification_log`, tipo `newsletter_edition:<edição>`).
4. Sair é um toque: no rodapé do e-mail (`/newsletter/sair`) ou no botão do próprio Gmail e do Apple Mail.

## Criar a edição do mês

Acrescentar uma entrada em `newsEditions.ts`, sem preço no texto (preço muda) e só com fatos conferidos. Fotos novas vão em `public/images/email`,
em JPEG de 1200 × 640. `src/lib/newsletter.test.ts` confere fotos, links e a versão em texto.

## Publicar

As imagens dos e-mails são servidas pela loja: publicar o site antes das funções. Funções que mudam: `send-email`, `newsletter-subscribe`,
`newsletter-confirm`, e as novas `newsletter-unsubscribe` e `newsletter-send`.

## Foto ao lado do remetente

O círculo que o Gmail mostra ao lado do nome não vem do e-mail nem do site. Para aparecer o brasão ali é preciso BIMI: DMARC do domínio em `quarantine` ou
`reject` (em 26/12/2026 está em `none`), o logo em SVG no formato pedido e um certificado pago (CMC ou VMC). Sem isso o Gmail mostra a letra do nome.
