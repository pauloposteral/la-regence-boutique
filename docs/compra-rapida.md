# Compra rápida

Três passos em uma janela sobre a página: café, entrega, pagamento. Código em `src/components/quickbuy`, regras em `src/hooks/useQuickPurchase.ts`.

## Endereço que abre a compra

`https://cafelaregence.com.br/?comprar=lr-caramelo-250g&moagem=media&pacotes=3`

- `comprar`: o endereço do café na loja (`lr-caramelo-250g`, `lr-mel-500g`).
- `moagem` (opcional): `graos`, `grossa`, `media`, `fina` ou `extra_fina`.
- `pacotes` (opcional): de 1 a 99.

## O que o servidor faz

Nada mudou no servidor. A janela usa `calcular-frete` e `create-checkout-payment`, que recalculam preço, estoque, desconto e frete. Total diferente do
mostrado volta como `total_drift` e nada é cobrado. O pedido só é pago pelo webhook do Stripe.

## Pix, cartão e carteiras

- Pix e cartão abrem a página do Stripe. Nela, o Apple Pay e o Google Pay aparecem junto do cartão quando o aparelho tem a carteira, sem configuração extra.
- Pagar sem sair da loja (Apple Pay dentro da janela) pede a chave pública do Stripe da La Regence e o registro do domínio em
  Configurações > Domínios de métodos de pagamento.

## Serviços de endereço

| Serviço | Para quê | Quando |
| --- | --- | --- |
| ViaCEP | CEP e busca por rua | Primeiro a responder |
| BrasilAPI | CEP | Se o ViaCEP falhar ou passar de 1,5 segundo |
| Photon (OpenStreetMap) | Rua pela posição do aparelho | Só depois do toque em "Usar minha localização" |

## Filme da abertura

`HERO_FILM.film` está `null` até o vídeo virar asset do Lovable. Arquivos prontos, sem som e em laço de 7 segundos:
`hero-torrador-1600.mp4` (1,9 MB, computador) e `hero-torrador-900.mp4` (1,6 MB, celular), guardados no Higgsfield da La Regence
(mídias `38fa0ae6-52e8-4083-be28-135ce7f347db` e `195e79b7-fd4e-4258-a6c2-0525dff583c6`).
