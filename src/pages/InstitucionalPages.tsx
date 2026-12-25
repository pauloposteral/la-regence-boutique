import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import HelpPage from "@/components/HelpPage";
import LabelTable from "@/components/LabelTable";
import { RETURNS_TABLE, SHIPPING_TABLE } from "@/lib/storeTables";
import type { Tone } from "@/lib/tones";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

interface InstitucionalPageProps {
  path: string;
  tone: Tone;
  title: string;
  intro: string;
  children: ReactNode;
}

const InstitucionalPage = ({ path, tone, title, intro, children }: InstitucionalPageProps) => (
  <HelpPage path={path} tone={tone} title={title} intro={<p>{intro}</p>} message={`Olá! Tenho uma dúvida sobre ${title.toLowerCase()}.`}>
    <article className="space-y-4 font-body text-lg leading-relaxed text-brown [&_h2]:font-display [&_h2]:text-[1.75rem] [&_h2]:leading-tight [&_h2]:text-brown-dark [&_h2:not(:first-child)]:pt-5 lg:[&_h2]:text-4xl [&>p]:max-w-prose [&_strong]:font-semibold [&_strong]:text-brown-dark">{children}</article>
  </HelpPage>
);

export const PoliticaPrivacidadePage = () => (
  <InstitucionalPage path="/politica-privacidade" tone="plum" title="Privacidade" intro="O que a loja guarda sobre você, para quê, e como pedir para apagar.">
    <p>A Cafe La Regence Limitada ("La Regence"), inscrita no CNPJ sob o nº 07.717.979/0001-62, com sede na Avenida Guanabara, 2919, Stella Maris, Andradina, SP, é responsável pelo tratamento dos dados pessoais coletados neste site.</p>
    <h2>1. Dados coletados</h2>
    <p>Coletamos dados pessoais que você nos fornece diretamente, como nome, e-mail, telefone, CPF e endereço de entrega ao criar sua conta ou realizar uma compra.</p>
    <h2>2. Finalidade do tratamento</h2>
    <p>Utilizamos seus dados para: processar pedidos e entregas, gerenciar sua conta, enviar comunicações sobre seus pedidos, oferecer promoções (com seu consentimento) e melhorar nossos serviços.</p>
    <h2>3. Compartilhamento</h2>
    <p>Seus dados poderão ser compartilhados com: transportadoras (para entrega), processadores de pagamento (Stripe), e autoridades quando exigido por lei. As mensagens que você escreve para o Tião são processadas por um serviço de inteligência artificial contratado pela loja, para montar a resposta. Não envie documentos nem dados de pagamento na conversa.</p>
    <p>Para completar o endereço, o CEP ou a rua que você digita é consultado nos serviços ViaCEP e BrasilAPI. Se você tocar em "Usar minha localização", a posição aproximada do aparelho é enviada uma vez ao serviço de mapas Photon, do OpenStreetMap, só para achar a rua, e a loja não a guarda. Se marcar "Lembrar de mim neste aparelho", seu nome, contato e endereço ficam no seu navegador por até seis meses, sem o CPF.</p>
    <h2>4. Seus direitos (LGPD)</h2>
    <p>Você pode solicitar acesso, correção, exclusão ou portabilidade dos seus dados a qualquer momento pelo e-mail contato@cafelaregence.com.br.</p>
    <h2>5. Segurança</h2>
    <p>Utilizamos criptografia SSL/TLS, autenticação segura e práticas de segurança da informação para proteger seus dados.</p>
    <p className="pt-4 text-base text-muted-foreground">Última atualização: dezembro de 2026.</p>
  </InstitucionalPage>
);

export const TermosPage = () => (
  <InstitucionalPage path="/termos" tone="plum" title="Termos de uso" intro="As regras da loja, em poucas linhas.">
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
  <InstitucionalPage path="/frete" tone="marigold" title="Frete e entrega" intro="De Andradina para todo o Brasil, com rastreio.">
    <LabelTable {...SHIPPING_TABLE} strong={2} note="O valor da compra conta depois dos descontos." />
    <h2>Prazo de entrega</h2>
    <p>O prazo depende da sua cidade e da transportadora. Ele aparece na página de cada café e no fechamento do pedido, assim que você informa o CEP.</p>
    <h2>Rastreamento</h2>
    <p>Quando o pacote sai, o código de rastreio chega no seu e-mail. Você também pode <Link to="/rastreio" className={linkClass}>rastrear pelo site</Link>.</p>
  </InstitucionalPage>
);

export const TrocasPage = () => (
  <InstitucionalPage path="/trocas" tone="cherry" title="Trocas e devoluções" intro="Mudou de ideia ou chegou com problema? A gente resolve.">
    <LabelTable {...RETURNS_TABLE} />
    <h2>Como pedir</h2>
    <ol className="max-w-prose list-decimal space-y-1 pl-6 marker:font-display marker:text-cherry">
      <li>Escreva para <a href="mailto:contato@cafelaregence.com.br" className={linkClass}>contato@cafelaregence.com.br</a> ou chame no WhatsApp <a href="tel:+5518996540883" className={linkClass}>(18) 99654-0883</a> com o número do pedido.</li>
      <li>Se chegou avariado ou com defeito de fabricação, mande fotos do produto.</li>
      <li>A gente responde em até 48 horas úteis.</li>
      <li>Com a troca ou a devolução aprovada, você recebe as instruções de envio.</li>
    </ol>
    <p>O prazo de 7 dias para desistir de uma compra pela internet é do Código de Defesa do Consumidor. O produto precisa voltar lacrado e na embalagem original.</p>
  </InstitucionalPage>
);
