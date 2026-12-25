import { useState } from "react";
import Layout from "@/components/layout/Layout";
import { Link } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const InstitucionalPage = ({ title, seoTitle, seoDesc, children }: { title: string; seoTitle?: string; seoDesc?: string; children: React.ReactNode }) => (
  <Layout>
    {(seoTitle || seoDesc) && <SEOHead title={seoTitle || title} description={seoDesc} />}
    <section className="py-12 lg:py-20 bg-background">
      <div className="container mx-auto px-4 lg:px-8 max-w-3xl">
        <h1 className="font-display text-3xl font-semibold mb-8">{title}</h1>
        <div className="prose prose-sm max-w-none font-body text-foreground leading-relaxed space-y-4">
          {children}
        </div>
      </div>
    </section>
  </Layout>
);

export const PoliticaPrivacidadePage = () => (
  <InstitucionalPage title="Política de Privacidade" seoTitle="Política de Privacidade" seoDesc="Saiba como a La Regence protege seus dados pessoais conforme a LGPD.">
    <p>A Cafe La Regence Limitada ("La Regence"), inscrita no CNPJ sob o nº 07.717.979/0001-62, com sede na Avenida Guanabara, 2919 — Stella Maris, Andradina-SP, é responsável pelo tratamento dos dados pessoais coletados neste site.</p>
    <h2 className="font-display text-xl font-semibold mt-6">1. Dados coletados</h2>
    <p>Coletamos dados pessoais que você nos fornece diretamente, como nome, e-mail, telefone, CPF e endereço de entrega ao criar sua conta ou realizar uma compra.</p>
    <h2 className="font-display text-xl font-semibold mt-6">2. Finalidade do tratamento</h2>
    <p>Utilizamos seus dados para: processar pedidos e entregas, gerenciar sua conta, enviar comunicações sobre seus pedidos, oferecer promoções (com seu consentimento) e melhorar nossos serviços.</p>
    <h2 className="font-display text-xl font-semibold mt-6">3. Compartilhamento</h2>
    <p>Seus dados poderão ser compartilhados com: transportadoras (para entrega), processadores de pagamento (Stripe), e autoridades quando exigido por lei. As mensagens que você escreve para o Tião são processadas por um serviço de inteligência artificial contratado pela loja, para montar a resposta. Não envie documentos nem dados de pagamento na conversa.</p>
    <h2 className="font-display text-xl font-semibold mt-6">4. Seus direitos (LGPD)</h2>
    <p>Você pode solicitar acesso, correção, exclusão ou portabilidade dos seus dados a qualquer momento pelo e-mail contato@cafelaregence.com.br.</p>
    <h2 className="font-display text-xl font-semibold mt-6">5. Segurança</h2>
    <p>Utilizamos criptografia SSL/TLS, autenticação segura e práticas de segurança da informação para proteger seus dados.</p>
    <p className="text-muted-foreground text-xs mt-8">Última atualização: Março de 2026.</p>
  </InstitucionalPage>
);

export const TermosPage = () => (
  <InstitucionalPage title="Termos de Uso" seoTitle="Termos de Uso" seoDesc="Termos e condições gerais de uso da loja La Regence Cafés Especiais.">
    <p>Ao utilizar o site cafelaregence.com.br, você concorda com estes termos de uso.</p>
    <h2 className="font-display text-xl font-semibold mt-6">1. Produtos</h2>
    <p>Os cafés disponíveis em nosso site são de produção artesanal e podem ter variações naturais. As imagens são ilustrativas e as descrições sensoriais são baseadas em degustação profissional.</p>
    <h2 className="font-display text-xl font-semibold mt-6">2. Preços e pagamento</h2>
    <p>Os preços são em Reais (R$) e incluem todos os impostos. Aceitamos cartão de crédito (via Stripe) e Pix. Descontos de Pix são aplicados automaticamente no checkout.</p>
    <h2 className="font-display text-xl font-semibold mt-6">3. Conta do usuário</h2>
    <p>Você é responsável por manter a segurança da sua conta e senha. A La Regence não se responsabiliza por acessos não autorizados decorrentes de negligência do usuário.</p>
    <h2 className="font-display text-xl font-semibold mt-6">4. Propriedade intelectual</h2>
    <p>Todo o conteúdo deste site (textos, imagens, logotipos, design) é propriedade da La Regence e protegido por direitos autorais.</p>
    <p className="text-muted-foreground text-xs mt-8">Última atualização: Março de 2026.</p>
  </InstitucionalPage>
);

export const FretePage = () => (
  <InstitucionalPage title="Política de Frete" seoTitle="Frete e Entregas" seoDesc="Informações sobre frete, prazos de entrega e rastreamento de pedidos da La Regence.">
    <h2 className="font-display text-xl font-semibold">Frete grátis</h2>
    <p>O frete é grátis nas compras acima de <strong>R$ 100,00</strong> para o estado de São Paulo e acima de <strong>R$ 150,00</strong> para o resto do Brasil. O valor conta depois dos descontos.</p>
    <h2 className="font-display text-xl font-semibold mt-6">Prazo de entrega</h2>
    <p>O prazo depende da sua cidade e da transportadora. Ele aparece na página de cada café e no fechamento do pedido, assim que você informa o CEP.</p>
    <h2 className="font-display text-xl font-semibold mt-6">Assinantes do Clube</h2>
    <p>Quem assina o Clube La Regence tem <strong>frete grátis</strong> em todas as entregas da assinatura, independentemente do valor.</p>
    <h2 className="font-display text-xl font-semibold mt-6">Rastreamento</h2>
    <p>Após o envio, você receberá um e-mail com o código de rastreamento. Também é possível acompanhar pela sua <Link to="/conta" className="text-gold-ink hover:underline">área do cliente</Link>.</p>
  </InstitucionalPage>
);

export const TrocasPage = () => (
  <InstitucionalPage title="Trocas e Devoluções" seoTitle="Trocas e Devoluções" seoDesc="Política de trocas, devoluções e reembolso da La Regence Cafés Especiais.">
    <h2 className="font-display text-xl font-semibold">Direito de arrependimento</h2>
    <p>Conforme o Código de Defesa do Consumidor, você pode desistir da compra em até <strong>7 dias corridos</strong> após o recebimento, desde que o produto esteja lacrado e em sua embalagem original.</p>
    <h2 className="font-display text-xl font-semibold mt-6">Produtos com defeito</h2>
    <p>Se o produto chegar avariado ou com defeito de fabricação, entre em contato conosco em até 30 dias pelo e-mail <a href="mailto:contato@cafelaregence.com.br" className="text-gold-ink hover:underline">contato@cafelaregence.com.br</a> ou WhatsApp <a href="tel:+5518996540883" className="text-gold-ink hover:underline">(18) 99654-0883</a>.</p>
    <h2 className="font-display text-xl font-semibold mt-6">Como solicitar</h2>
    <ol className="list-decimal pl-6 space-y-1">
      <li>Entre em contato informando o número do pedido</li>
      <li>Envie fotos do produto (se aplicável)</li>
      <li>Aguarde a análise em até 48h úteis</li>
      <li>Após aprovação, enviaremos as instruções de devolução</li>
    </ol>
    <h2 className="font-display text-xl font-semibold mt-6">Reembolso</h2>
    <p>O reembolso será realizado na mesma forma de pagamento original em até 10 dias úteis após recebermos o produto devolvido.</p>
  </InstitucionalPage>
);

export const ContatoPage = () => {
  const [honeypot, setHoneypot] = useState("");
  const [formData, setFormData] = useState({ nome: "", email: "", assunto: "", mensagem: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return;
    if (!formData.nome || !formData.email || !formData.mensagem) return;

    setSending(true);
    const { error } = await supabase.from("contact_messages" as any).insert({
      nome: formData.nome.trim().slice(0, 100),
      email: formData.email.trim().slice(0, 255),
      assunto: formData.assunto.trim().slice(0, 200) || null,
      mensagem: formData.mensagem.trim().slice(0, 2000),
    });
    setSending(false);

    if (error) {
      toast.error("Erro ao enviar mensagem. Tente novamente.");
      return;
    }
    setSubmitted(true);
  };

  return (
    <InstitucionalPage title="Fale Conosco" seoTitle="Contato" seoDesc="Entre em contato com a La Regence por WhatsApp, e-mail ou formulário. Atendimento de Seg a Sáb, 8h às 18h.">
      <p>Escolha o jeito mais fácil para você:</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6 not-prose">
        <div className="border border-border rounded-xl p-5">
          <h3 className="font-display text-base font-semibold mb-2">WhatsApp</h3>
          <p className="font-body text-sm text-muted-foreground mb-3">Atendimento rápido de Seg a Sáb, 8h às 18h</p>
          <a href="https://wa.me/5518996540883?text=Olá! Gostaria de mais informações sobre os cafés La Regence." target="_blank" rel="noopener noreferrer" className="font-body text-sm text-gold-ink hover:underline font-medium">(18) 99654-0883</a>
        </div>
        <div className="border border-border rounded-xl p-5">
          <h3 className="font-display text-base font-semibold mb-2">E-mail</h3>
          <p className="font-body text-sm text-muted-foreground mb-3">Respondemos em até 24h úteis</p>
          <a href="mailto:contato@cafelaregence.com.br" className="font-body text-sm text-gold-ink hover:underline font-medium">contato@cafelaregence.com.br</a>
        </div>
      </div>
      <div className="border border-border rounded-xl p-5 mt-4 not-prose">
        <h3 className="font-display text-base font-semibold mb-2">Endereço</h3>
        <p className="font-body text-sm text-muted-foreground">
          Av. Guanabara, 2919 — Stella Maris, Andradina-SP<br />
          Seg a Sáb, 8h às 18h
        </p>
      </div>

      {/* Contact Form */}
      <div className="border border-border rounded-xl p-5 mt-4 not-prose">
        <h3 className="font-display text-base font-semibold mb-4">Envie uma mensagem</h3>
        {submitted ? (
          <p className="font-body text-sm text-gold-ink font-medium">Mensagem enviada. A gente responde por e-mail.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="absolute opacity-0 h-0 w-0 overflow-hidden"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <input className="w-full border border-border rounded-lg px-3 py-3 font-body text-base focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none transition-colors" aria-label="Seu nome" autoComplete="name" placeholder="Seu nome" value={formData.nome} onChange={(e) => setFormData(f => ({ ...f, nome: e.target.value }))} required maxLength={100} />
            <input type="email" className="w-full border border-border rounded-lg px-3 py-3 font-body text-base focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none transition-colors" aria-label="Seu e-mail" autoComplete="email" placeholder="Seu e-mail" value={formData.email} onChange={(e) => setFormData(f => ({ ...f, email: e.target.value }))} required maxLength={255} />
            <select aria-label="Assunto" className="w-full border border-border rounded-lg px-3 py-3 font-body text-base focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none transition-colors" value={formData.assunto} onChange={(e) => setFormData(f => ({ ...f, assunto: e.target.value }))}>
              <option value="">Selecione o assunto</option>
              <option value="Dúvida">Dúvida</option>
              <option value="Sugestão">Sugestão</option>
              <option value="Reclamação">Reclamação</option>
              <option value="Parceria">Parceria</option>
              <option value="Outro">Outro</option>
            </select>
            <textarea className="w-full border border-border rounded-lg px-3 py-2 font-body text-sm min-h-[100px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none transition-colors" aria-label="Sua mensagem" placeholder="Sua mensagem" value={formData.mensagem} onChange={(e) => setFormData(f => ({ ...f, mensagem: e.target.value }))} required maxLength={2000} />
            <button type="submit" disabled={sending} className="bg-gold text-brown-deep px-6 py-2 rounded-full font-body text-sm font-medium tracking-wider uppercase hover:bg-gold-light transition-colors disabled:opacity-50">
              {sending ? "Enviando..." : "Enviar"}
            </button>
          </form>
        )}
      </div>
    </InstitucionalPage>
  );
};

export const RastreamentoPage = () => {
  return (
    <InstitucionalPage title="Rastrear Pedido" seoTitle="Rastrear Pedido" seoDesc="Acompanhe o status do seu pedido La Regence em tempo real.">
      <p>Para rastrear seu pedido, acesse sua <Link to="/conta" className="text-gold-ink hover:underline font-medium">área do cliente</Link> e veja o status e código de rastreamento na aba "Pedidos".</p>
      <p>Se você comprou como visitante, entre em contato pelo <a href="https://wa.me/5518996540883" target="_blank" rel="noopener noreferrer" className="text-gold-ink hover:underline">WhatsApp</a> informando o e-mail usado na compra e ajudaremos a localizar seu pedido.</p>
    </InstitucionalPage>
  );
};
