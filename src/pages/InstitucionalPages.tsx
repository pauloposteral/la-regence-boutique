import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import HelpPage from "@/components/HelpPage";
import HelpTiles from "@/components/HelpTiles";
import PersonPhoto from "@/components/PersonPhoto";
import LabelTable from "@/components/LabelTable";
import { RETURNS_TABLE, SHIPPING_TABLE } from "@/lib/storeTables";
import type { Tone } from "@/lib/tones";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";

const articleClass = "font-body text-[1.0625rem] leading-relaxed text-brown [&>*+*]:mt-3.5 [&_h2]:type-sub [&_h2]:text-plum [&>*+h2]:mt-6 [&>p]:max-w-prose [&_strong]:font-semibold [&_strong]:text-brown-dark lg:text-lg";
const panelText = "font-body text-base leading-snug text-brown lg:text-lg lg:leading-relaxed";
const panelTitle = "type-sub text-plum";

/** @example deadlineParts("7 dias corridos depois de receber") // ["7 dias", "corridos depois de receber"] */
function deadlineParts(when: string): [string, string] {
  const days = when.match(/^(?:Até )?(\d+ dias)/);
  return days ? [days[0], when.slice(days[0].length).trim()] : [when, ""];
}

interface InstitucionalPageProps {
  path: string;
  tone: Tone;
  title: string;
  intro: string;
  children: ReactNode;
}

const InstitucionalPage = ({ path, tone, title, intro, children }: InstitucionalPageProps) => (
  <HelpPage pages path={path} tone={tone} title={title} intro={<p>{intro}</p>} message={`Olá! Tenho uma dúvida sobre ${title.toLowerCase()}.`}>
    <article className={articleClass}>{children}<div className="keep pt-2 lg:hidden"><HelpTiles message={`Olá! Tenho uma dúvida sobre ${title.toLowerCase()}.`} /></div></article>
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
  <HelpPage
    path="/frete" tone="marigold" title="Frete e entrega" intro={<p>De Andradina para todo o Brasil, com rastreio.</p>} message="Olá! Tenho uma dúvida sobre frete e entrega."
    person={<PersonPhoto name="entrega" silent eager sizes="36rem" className="h-full w-full object-[50%_32%]" />}
    panels={[
      { id: "preco", label: "Quanto custa", content: <div className="flex h-full flex-col justify-between gap-4"><LabelTable {...SHIPPING_TABLE} strong={2} note="O valor da compra conta depois dos descontos." /><p className={panelText}>Abaixo disso, o valor aparece na página de cada café e no fechamento, assim que você informa o CEP.</p></div> },
      {
        id: "prazo", label: "Prazo e rastreio",
        content: (
          <div className="flex h-full flex-col gap-3 lg:block">
            <PersonPhoto name="entrega" silent sizes="92vw" className="h-0 min-h-[6rem] w-full flex-1 rounded-2xl object-[50%_28%] low:hidden lg:hidden" />
            <div>
              <h2 className={panelTitle}>Prazo de entrega</h2>
              <p className={`mt-1 ${panelText}`}>Depende da sua cidade e da transportadora. O dia de chegada aparece quando você informa o CEP.</p>
              <h2 className={`mt-3 lg:mt-8 ${panelTitle}`}>Rastreamento</h2>
              <p className={`mt-1 ${panelText}`}>Quando o pacote sai, o código chega no seu e-mail. Você também pode <Link to="/rastreio" className={linkClass}>rastrear pelo site</Link>.</p>
            </div>
          </div>
        ),
      },
    ]}
  />
);

export const TrocasPage = () => (
  <HelpPage
    path="/trocas" tone="cherry" title="Trocas e devoluções" longTitle intro={<p>Mudou de ideia? Chegou com problema? A gente resolve.</p>} message="Olá! Tenho uma dúvida sobre trocas e devoluções."
    panels={[
      { id: "prazos", label: "Prazos", content: <LabelTable caption={RETURNS_TABLE.caption} captionHidden="phone" head={["Prazo", "O que houve e o que fazer"]} rows={RETURNS_TABLE.rows.map(([what, when, how]) => {
        const [days, rest] = deadlineParts(when);
        return [<span className="type-name whitespace-nowrap font-normal text-cherry">{days}</span>, <><strong className="block font-semibold">{what}</strong>{rest && `${rest[0].toUpperCase()}${rest.slice(1)}. `}{how}.</>];
      })} /> },
      {
        id: "como-pedir", label: "Como pedir",
        content: (
          <div className={panelText}>
            <h2 className={`hidden lg:block ${panelTitle}`}>Como pedir</h2>
            <ol className="max-w-prose list-decimal space-y-2 pl-6 marker:font-display marker:text-cherry lg:mt-3">
              <li>Escreva para <a href="mailto:contato@cafelaregence.com.br" className={linkClass}>contato@cafelaregence.com.br</a> ou chame no WhatsApp <a href="tel:+5518996540883" className={linkClass}>(18) 99654-0883</a> com o número do pedido.</li>
              <li>Se chegou avariado ou com defeito de fabricação, mande fotos do produto.</li>
              <li>A gente responde em até 48 horas úteis.</li>
              <li>Com a troca ou a devolução aprovada, você recebe as instruções de envio.</li>
            </ol>
            <p className="mt-3 max-w-prose rounded-2xl bg-cherry-soft p-3 lg:mt-6 lg:p-5">O prazo de 7 dias para desistir de uma compra pela internet é do Código de Defesa do Consumidor. O produto precisa voltar lacrado e na embalagem original.</p>
          </div>
        ),
      },
    ]}
  />
);
