# Plano: carrinho, preço, ícones, logomarca, SEO e auditoria de bugs

## 1. Bug crítico do carrinho (o print: "Você tem 7.5707913399…" / "Valor inválido")
Causa confirmada no código: ao entrar na conta, o carrinho do aparelho é **somado** ao carrinho salvo na nuvem e o resultado é gravado de volta. Cada novo login/aba soma de novo, então a quantidade cresce sem parar até virar um número absurdo — e o preço total deixa de ser válido.
- Mesclar sem somar: mesmo item fica com a maior quantidade, não a soma.
- Limpar dados ao carregar (aparelho e nuvem): quantidade inteira entre 1 e 99; itens corrompidos são descartados ou corrigidos.
- Limitar quantidade também ao adicionar/alterar.
- Aviso do carrinho abandonado e selo do menu inferior mostram número formatado ("3 itens", máx. "99+").
- Testes: login repetido não multiplica; quantidade inválida é saneada; banner nunca mostra decimal.

## 2. Preço
- Revisar exibição de preço em cards, página do produto, carrinho, checkout e banner com a regra única de dinheiro já existente.
- Nenhum preço comercial do banco será alterado sem sua confirmação.

## 3. Ícones e logomarca
- Hoje existem 3 favicons (jpeg/png/svg) e o ícone da tela inicial do celular usa o mesmo PNG.
- Gerar a partir da logomarca oficial: favicon SVG + PNG 32/180/192/512, ícone do iPhone e manifest corretos; remover duplicados.
- Revisar logomarca no topo/rodapé (nitidez, proporção, texto alternativo).

## 4. SEO completo
- Rodar o scanner de SEO e Search Console; corrigir achados.
- Título/descrição/canonical/og por página (cafelaregence.com.br), dados estruturados Organization/Product/Breadcrumb, sitemap com produtos ativos, robots.

## 5. Auditoria de bugs
- Logs de erro, Sentry, scanner de segurança e dependências, testes completos, tipos, build.
- Navegação real (Chromium/WebKit, celular) em home, catálogo, produto, carrinho, checkout simulado, login.
- Corrigir só o que for comprovado; lista do que ficar pendente.

## Fora do escopo
Sem rebrand, sem mudar paleta/fontes, sem alterar TV, sem compras reais, publicação só após sua aprovação.

## Detalhes técnicos
- `CartContext.mergeRemote`: substituir soma por `max`, adicionar `sanitizeCartItems` (Number.isInteger, 1..99, preço finito) aplicado em localStorage, remoto e updateQuantity.
- Testes em Vitest junto aos existentes.
