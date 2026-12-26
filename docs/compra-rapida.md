# Compra

Uma janela só, sobre qualquer página: café, entrega (endereço e quem recebe) e pagamento. Código em `src/components/quickbuy`, regras em
`src/hooks/useQuickPurchase.ts`. O carrinho abre a mesma janela em `/?comprar=carrinho`, e `/checkout` leva para lá.

## Endereço que abre a compra

`https://cafelaregence.com.br/?comprar=lr-caramelo-250g&moagem=media&pacotes=3`

- `comprar`: o endereço do café na loja (`lr-caramelo-250g`, `lr-mel-500g`).
- `moagem` (opcional): `graos`, `grossa`, `media`, `fina` ou `extra_fina`.
- `pacotes` (opcional): de 1 a 99.

## O que o servidor faz

`calcular-frete` e `create-checkout-payment` recalculam preço, estoque, desconto e frete. Total diferente do mostrado volta como `total_drift` e nada é cobrado.
O pedido só vira pago em `_shared/orderPaid.ts`, uma vez, chamado pelo webhook do Stripe ou por `payment-status`.

## Pagar dentro da loja

A página manda `dentro: true`. Um servidor antigo ignora isso e devolve o endereço da página do Stripe; a janela aceita os dois.

- **Pix**: o servidor cria e confirma um PaymentIntent e devolve o código e a imagem. A janela pergunta a `payment-status` até o dinheiro chegar.
- **Cartão, Apple Pay e Google Pay**: só com a chave pública do Stripe da La Regence no segredo `STRIPE_PUBLISHABLE_KEY` das funções (começa com `pk_live_`).
  Sem ela, o cartão continua abrindo a página do Stripe. Apple Pay e Google Pay também pedem o domínio registrado no Stripe, em Configurações > Domínios de
  métodos de pagamento.
- O webhook precisa receber `checkout.session.completed`, `payment_intent.succeeded` e `payment_intent.payment_failed`.

## Serviços de endereço

| Serviço | Para quê | Quando |
| --- | --- | --- |
| ViaCEP | CEP e busca por rua | Primeiro a responder |
| BrasilAPI | CEP | Se o ViaCEP falhar ou passar de 1,5 segundo |
| Photon (OpenStreetMap) | Rua pela posição do aparelho | Só depois do toque em "Usar minha localização" |
