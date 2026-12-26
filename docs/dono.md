# Preços e mudanças pelo WhatsApp

## A conta

`supabase/functions/_shared/pricing.ts`, usada pela página **Preços** do painel (`/admin/precos`) e pelo Tião.

| Parte | De onde vem |
| --- | --- |
| Saca de 60 kg (R$ 2.600), perda na torra (15%), embalagem (R$ 5) | Paulo, 25/12/2026 |
| Caixa (R$ 3) e imposto (8%) | Chute, até o Paulo e o contador dizerem |
| Stripe: cartão 3,99% + R$ 0,39, Pix 1,19%, assinatura mais 0,7% | stripe.com/br/pricing, 25/12/2026 |
| Frete: 1, 2 e 3 pacotes, PAC de Andradina para São Paulo e para Rio, Curitiba e Belo Horizonte | Cotado na própria loja, 25/12/2026. Três pacotes para São Paulo é estimativa |

A sobra é o que fica depois de café, embalagem, caixa, frete, Stripe e imposto. Gás, equipe e aluguel saem dela.

## A função `loja-dono`

Chamada pelo Tião, do computador da loja, quando o Paulo pede no privado dele. Quem chama se identifica com a sessão do LR PDV (`_shared/pdvStaff.ts`); só o
usuário do Tião e um administrador passam. Não há chave nova.

- **Muda**: produto (preço, oferta, à venda, destaque, estoque, descrição, notas, pontuação), cupom e aviso. Lista fechada em `_shared/ownerStore.ts`.
- **Não muda**: preço do Clube (mora no Stripe e em `clubPrices.ts`), limite do frete grátis (está escrito em várias páginas), nome e endereço do produto.
- **Uma ordem, uma vez**: cada pedido traz uma chave, guardada em `webhook_events`.
- **Pergunta de novo** quando o preço muda mais de 50% ou quando a loja perderia dinheiro.
- **Desfazer**: cada mudança fica em `admin_audit_log` com o antes e o depois. Só desfaz se ninguém mexeu no mesmo campo depois.

O próximo passo da loja é vender por agentes de IA (UCP, Universal Commerce Protocol). Ele depende do pagamento dentro da loja estar no ar.
