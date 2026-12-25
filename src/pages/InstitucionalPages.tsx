import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import SEOHead from "@/components/SEOHead";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

const InstitucionalPage = ({ title, seoTitle, seoDesc, children }: { title: string; seoTitle?: string; seoDesc?: string; children: ReactNode }) => (
  <Layout>
    {(seoTitle || seoDesc) && <SEOHead title={seoTitle || title} description={seoDesc} />}
    <article className="mx-auto max-w-3xl px-5 pb-12 pt-6 lg:pb-24 lg:pt-16">
      <PageTitle title={title} />
      <div className="mt-6 space-y-4 font-body text-lg leading-relaxed text-brown lg:mt-10 [&_h2]:font-display [&_h2]:text-[1.75rem] [&_h2]:leading-tight [&_h2]:text-brown-dark [&_h2:not(:first-child)]:pt-5 lg:[&_h2]:text-4xl [&_strong]:font-semibold [&_strong]:text-brown-dark">{children}</div>
    </article>
  </Layout>
);

export const PoliticaPrivacidadePage = () => (
  <InstitucionalPage title="Privacidade" seoTitle="Política de Privacidade" seoDesc="Saiba como a La Regence protege seus dados pessoais conforme a LGPD.">
    <p>A Cafe La Regence Limitada ("La Regence"), inscrita no CNPJ sob o nº 07.717.979/0001-62, com sede na Avenida Guanabara, 2919 — Stella Maris, Andradina-SP, é responsável pelo tratamento dos dados pessoais coletados neste site.</p>
    <h2>1. Dados coletados</h2>
    <p>Coletamos dados pessoais que você nos fornece diretamente, como nome, e-mail, telefone, CPF e endereço de entrega ao criar sua conta ou realizar uma compra.</p>
    <h2>2. Finalidade do tratamento</h2>
    <p>Utilizamos seus dados para: processar pedidos e entregas, gerenciar sua conta, enviar comunicações sobre seus pedidos, oferecer promoções (com seu consentimento) e melhorar nossos serviços.</p>
    <h2>3. Compartilhamento</h2>
    <p>Seus dados poderão ser compartilhados com: transportadoras (para entrega), processadores de pagamento (Stripe), e autoridades quando exigido por lei. As mensagens que você escreve para o Tião são processadas por um serviço de inteligência artificial contratado pela loja, para montar a resposta. Não envie documentos nem dados de pagamento na conversa.</p>
    <h2>4. Seus direitos (LGPD)</h2>
    <p>Você pode solicitar acesso, correção, exclusão ou portabilidade dos seus dados a qualquer momento pelo e-mail contato@cafelaregence.com.br.</p>
    <h2>5. Segurança</h2>
    <p>Utilizamos criptografia SSL/TLS, autenticação segura e práticas de segurança da informação para proteger seus dados.</p>
    <p className="pt-4 text-base text-muted-foreground">Última atualização: Março de 2026.</p>
  </InstitucionalPage>
);

export const TermosPage = () => (
  <InstitucionalPage title="Termos de uso" seoTitle="Termos de Uso" seoDesc="Termos e condições gerais de uso da loja La Regence Cafés Especiais.">
    <p>Ao utilizar o site cafelaregence.com.br, você concorda com estes termos de uso.</p>
    <h2>1. Produtos</h2>
    <p>Os cafés disponíveis em nosso site são de produção artesanal e podem ter variações naturais. As imagens são ilustrativas e as descrições sensoriais são baseadas em degustação profissional.</p>
    <h2>2. Preços e pagamento</h2>
    <p>Os preços são em Reais (R$) e incluem todos os impostos. Aceitamos cartão de crédito (via Stripe) e Pix. Descontos de Pix são aplicados automaticamente no checkout.</p>
    <h2>3. Conta do usuário</h2>
    <p>Você é responsável por manter a segurança da sua conta e senha. A La Regence não se responsabiliza por acessos não autorizados decorrentes de negligência do usuário.</p>
    <h2>4. Propriedade intelectual</h2>
    <p>Todo o conteúdo deste site (textos, imagens, logotipos, design) é propriedade da La Regence e protegido por direitos autorais.</p>
    <p className="pt-4 text-base text-muted-foreground">Última atualização: Março de 2026.</p>
  </InstitucionalPage>
);

export const FretePage = () => (
  <InstitucionalPage title="Frete e entrega" seoTitle="Frete e Entregas" seoDesc="Informações sobre frete, prazos de entrega e rastreamento de pedidos da La Regence.">
    <h2>Frete grátis</h2>
    <p>O frete é grátis nas compras a partir de <strong>R$&nbsp;100,00</strong> para o estado de São Paulo e a partir de <strong>R$&nbsp;150,00</strong> para o resto do Brasil. O valor conta depois dos descontos.</p>
    <h2>Prazo de entrega</h2>
    <p>O prazo depende da sua cidade e da transportadora. Ele aparece na página de cada café e no fechamento do pedido, assim que você informa o CEP.</p>
    <h2>Assinantes do Clube</h2>
    <p>Quem assina o Clube La Regence tem <strong>frete grátis</strong> em todas as entregas da assinatura, independentemente do valor.</p>
    <h2>Rastreamento</h2>
    <p>Quando o pacote sai, o código de rastreio chega no seu e-mail. Você também pode <Link to="/rastreio" className={linkClass}>rastrear pelo site</Link>.</p>
  </InstitucionalPage>
);

export const TrocasPage = () => (
  <InstitucionalPage title="Trocas e devoluções" seoTitle="Trocas e Devoluções" seoDesc="Política de trocas, devoluções e reembolso da La Regence Cafés Especiais.">
    <h2>Direito de arrependimento</h2>
    <p>Conforme o Código de Defesa do Consumidor, você pode desistir da compra em até <strong>7 dias corridos</strong> após o recebimento, desde que o produto esteja lacrado e em sua embalagem original.</p>
    <h2>Produtos com defeito</h2>
    <p>Se o produto chegar avariado ou com defeito de fabricação, entre em contato conosco em até 30 dias pelo e-mail <a href="mailto:contato@cafelaregence.com.br" className={linkClass}>contato@cafelaregence.com.br</a> ou WhatsApp <a href="tel:+5518996540883" className={linkClass}>(18) 99654-0883</a>.</p>
    <h2>Como solicitar</h2>
    <ol className="list-decimal pl-6 space-y-1">
      <li>Entre em contato informando o número do pedido</li>
      <li>Envie fotos do produto (se aplicável)</li>
      <li>Aguarde a análise em até 48h úteis</li>
      <li>Após aprovação, enviaremos as instruções de devolução</li>
    </ol>
    <h2>Reembolso</h2>
    <p>O reembolso será realizado na mesma forma de pagamento original em até 10 dias úteis após recebermos o produto devolvido.</p>
  </InstitucionalPage>
);
