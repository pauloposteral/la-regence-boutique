import { COFFEE_FACTS } from "./coffeeFacts.ts";
import { SITE, WHATSAPP, a, button, curiosity, dataTable, escape, facts, lines, link, p, page, plainText, progress, strong, text, type EmailPhoto, type EmailTone } from "./emailParts.ts";
import { editionBody, findEdition } from "./newsEditions.ts";

/**
 * Every e-mail of the store, in the colors of the pack: one ground and one photo per subject, the label for the data
 * and a curiosity about coffee at the end. Pure text in, HTML out, so it is tested without Deno.
 */
export type EmailData = Record<string, unknown>;
export interface Email { subject: string; html: string; text: string }

interface Look { tone: EmailTone; photo?: EmailPhoto }
interface Message { subject: string; preview: string; look: Look; heading: string; body: string; leave?: string }

const SIGNATURE = p(`Respeita o grão.<br>${strong("Paulo, Café La Regence")}`);
const TEAM: Look = { tone: "plum" };

/** Subjects are plain text: no line breaks, and no escaping, which the inbox would show. */
const plain = (value: unknown) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();
const leaveLink = (d: EmailData) => `${SITE}/newsletter/sair?token=${encodeURIComponent(plain(d.token))}`;

/** The same quantities and purchase references for the customer and the packing team. */
function orderDetails(d: EmailData, admin = false): string {
  const code = orderCode(d);
  const reference = d.orderNumber ? `#${text(d.orderNumber)} · ${code}` : code;
  const summary = String(d.itemSummary ?? "").split("\n").map(text).join("<br>");
  const contact: [string, string][] = admin ? [
    ["Destinatário", text(d.customerName)], ["E-mail", text(d.customerEmail)], ["Telefone", text(d.customerPhone)],
  ] : [];
  return facts([
    ["Pedido", reference], ...contact, ["Unidades", text(d.itemCount)], ["Itens", summary],
    ["Total", `R$ ${text(d.total)}`], ["Pagamento", text(d.paymentMethod)],
  ]);
}

const TEMPLATES = {
  newsletter_confirm: (d) => ({
    subject: "Confirme a sua inscrição", preview: "Falta um toque para receber as novidades da torrefação.", look: { tone: "leaf", photo: "prensa-francesa" },
    heading: "Falta só um toque",
    body: p("Confirme o seu e-mail para receber as novidades da torrefação: curiosidades, receitas e o aviso de café novo. Se não foi você, é só ignorar.")
      + button(`${SITE}/newsletter/confirmar?token=${encodeURIComponent(plain(d.token))}`, "Confirmar inscrição"),
  }),

  newsletter_welcome: (d) => ({
    subject: "Boas-vindas à torrefação", preview: "O seu cupom, a medida certa de café e uma curiosidade para começar.", look: { tone: "marigold", photo: "ramo-de-cafe" },
    heading: "Que bom ter você aqui",
    body: p("Uma vez por mês, no máximo, você recebe daqui uma receita, uma curiosidade e o aviso de café novo.")
      + facts([["Seu cupom", strong("BEMVINDO10")], ["Vale", "10% nas compras a partir de R$ 80"], ["Como usar", "Escreva no carrinho e toque em Aplicar"]], "Para começar")
      + button(`${SITE}/cafes`, "Ver os cafés")
      + dataTable({ caption: "A medida certa", head: ["Água", "Intenso", "Mais leve"], rows: [["200 ml", "20 g", "14 g"], ["600 ml", "60 g", "42 g"], ["1 litro", "100 g", "70 g"]] })
      + curiosity(COFFEE_FACTS.fruta) + SIGNATURE,
    leave: leaveLink(d),
  }),

  newsletter_edition: (d) => {
    const edition = findEdition(d.edition);
    if (!edition) return null;
    return { subject: edition.subject, preview: edition.preview, look: { tone: edition.tone, photo: edition.photo }, heading: edition.heading, body: editionBody(edition), leave: leaveLink(d) };
  },

  order_confirmation: (d) => {
    const code = orderCode(d);
    return {
      subject: `Pedido ${code} confirmado`, preview: "O pagamento caiu. O café já entrou na fila.", look: { tone: "marigold", photo: "xicara" },
      heading: "Pedido pago",
      body: progress(1) + p("O pagamento caiu e o café já entrou na fila. O código de rastreio chega aqui no dia do envio.")
        + orderDetails(d) + button(trackLink(code), "Acompanhar o pedido")
        + curiosity(COFFEE_FACTS.gas),
    };
  },

  order_pending: (d) => {
    const code = orderCode(d);
    return {
      subject: "Seu café está separado", preview: "O pagamento não terminou. Dá para refazer em um minuto.", look: { tone: "marigold", photo: "cafeteira-italiana" },
      heading: "Seu café está separado",
      body: p(`O pagamento do pedido ${strong(code)} não terminou. Se ainda quiser, é só refazer: o Pix vence em pouco tempo, e o novo sai na hora.`)
        + button(`${SITE}/cafes`, "Voltar para a loja") + p(`Se algo deu errado, ${a(WHATSAPP, "fale com a gente no WhatsApp")}.`),
    };
  },

  order_shipped: (d) => {
    const code = orderCode(d);
    return {
      subject: `Seu café saiu (pedido ${code})`, preview: "O pacote já está com a transportadora.", look: { tone: "cherry", photo: "verde-e-torrado" },
      heading: "Seu café está a caminho",
      body: progress(3) + p("O pacote já está com a transportadora.")
        + facts([["Pedido", code], ["Transportadora", text(d.carrier)], ["Rastreio", text(d.trackingCode)]]) + button(link(d.trackingUrl, trackLink(code)), "Rastrear a entrega")
        + curiosity(COFFEE_FACTS.peso),
    };
  },

  order_delivered: (d) => ({
    subject: `Pedido ${orderCode(d)} entregue`, preview: "Conte como ficou na xícara.", look: { tone: "leaf", photo: "prensa-francesa" },
    heading: "Seu café chegou",
    body: progress(4) + p("Que ele renda boas xícaras. Depois de provar, conte na página do café como ficou: isso ajuda quem ainda está escolhendo.")
      + button(`${SITE}/cafes`, "Contar como ficou") + curiosity(COFFEE_FACTS.moer),
  }),

  status_update: (d) => {
    const code = orderCode(d);
    return {
      subject: `Novidade no pedido ${code}`, preview: text(d.status), look: { tone: "plum" }, heading: text(d.status) || "Seu pedido andou",
      body: facts([["Pedido", code], ["Rastreio", text(d.trackingCode)]]) + button(trackLink(code), "Acompanhar o pedido"),
    };
  },

  review_request: (d) => ({
    subject: "Como ficou o seu café?", preview: "Uma linha sua ajuda quem está escolhendo.", look: { tone: "marigold", photo: "xicara" },
    heading: "Como ficou o seu café?",
    body: p(`${d.name ? `${text(d.name)}, faz` : "Faz"} alguns dias que o pedido ${strong(orderCode(d))} chegou. Uma linha sua na página do café ajuda quem ainda está escolhendo.`)
      + button(`${SITE}/cafes`, "Avaliar o café") + curiosity(COFFEE_FACTS.aroma),
  }),

  back_in_stock: (d) => ({
    subject: `${plain(d.produtoNome) || "Seu café"} voltou`, preview: "Você pediu para avisar.", look: { tone: "marigold", photo: "ramo-de-cafe" },
    heading: `${text(d.produtoNome) || "Seu café"} voltou`,
    body: p("Você pediu para avisar, e ele já está na loja de novo. Este é o único e-mail deste aviso.")
      + button(`${SITE}/cafe/${encodeURIComponent(plain(d.slug))}`, "Ver o café"),
  }),

  subscription_confirmed: (d) => ({
    subject: "Sua assinatura está confirmada", preview: `Plano ${text(d.plano)}. Seu café sai até ${text(d.despacharAte) || "3 dias úteis"}.`, look: { tone: "cherry", photo: "verde-e-torrado" },
    heading: d.enderecoRecebido ? "Endereço recebido" : `Bem-vindo ao Clube${d.nome ? `, ${text(d.nome)}` : ""}`,
    body: p(`${d.enderecoRecebido ? "Agora sim: o" : "O pagamento caiu e o"} seu café sai de Andradina até ${strong(text(d.despacharAte) || "3 dias úteis")}. O código de rastreio chega por aqui.`)
      + facts([["Plano", `${text(d.plano)}, R$ ${text(d.valor)} por mês`], ["Café", text(d.cafe) || "Surpresa do mês"], ["Moagem", text(d.moagem)], ["Próxima cobrança", text(d.proximaCobranca)], ["Entrega", lines(d.endereco)]])
      + button(`${SITE}/conta?tab=assinatura`, "Ver minha assinatura") + curiosity(COFFEE_FACTS.gas) + SIGNATURE,
  }),

  subscription_address_needed: (d) => ({
    subject: d.lembrete ? "Seu café espera um endereço" : "Falta só o endereço do seu café", preview: "Leva um minuto.", look: { tone: "cherry" },
    heading: `${d.nome ? `${text(d.nome)}, falta` : "Falta"} só o endereço`,
    body: p(`A sua assinatura ${strong(text(d.plano))} está ativa e o pagamento, confirmado. Só não temos para onde mandar o café.`)
      + button(link(d.link, `${SITE}/assinatura/endereco`), "Informar o endereço") + p("Depois disso ele sai em até 3 dias úteis, com rastreio. Se preferir, responda este e-mail com o endereço completo e o CEP.") + SIGNATURE,
  }),

  subscription_shipped: (d) => ({
    subject: "O café do mês saiu", preview: `Rastreio ${text(d.codigoRastreio)}`, look: { tone: "cherry", photo: "verde-e-torrado" },
    heading: "O café do mês está a caminho",
    body: p("Uma dica: café recém-torrado gosta de descansar uns dias. Quando chegar, vai estar no ponto.")
      + facts([["Transportadora", text(d.transportadora)], ["Rastreio", text(d.codigoRastreio)], ["Entrega", lines(d.endereco)]])
      + button(link(d.urlRastreio, `${SITE}/conta?tab=assinatura`), "Rastrear a entrega") + curiosity(COFFEE_FACTS.prensa) + SIGNATURE,
  }),

  admin_new_order: (d) => ({
    subject: `Pedido novo ${orderCode(d)}, R$ ${plain(d.total)}`, preview: "Pago, pronto para separar.", look: TEAM, heading: "Pedido novo, já pago",
    body: orderDetails(d, true)
      + (d.confirmationFailed ? p(strong("Confirmação não enviada") + ". Confira o e-mail do comprador no painel.") : "")
      + button(`${SITE}/admin/pedidos`, "Abrir no painel"),
  }),

  admin_new_subscription: (d) => ({
    subject: `Assinatura nova: ${plain(d.nome) || plain(d.email) || "cliente"}, ${plain(d.plano)}, R$ ${plain(d.valor)} por mês`, preview: d.endereco ? "Com endereço." : "Sem endereço.", look: TEAM, heading: "Assinatura nova, já paga",
    body: (d.endereco ? "" : p(strong("Está sem endereço. O cliente já recebeu o pedido por e-mail.")))
      + facts([["Cliente", text(d.nome)], ["E-mail", text(d.email)], ["Telefone", text(d.telefone)], ["Plano", `${text(d.plano)}, R$ ${text(d.valor)} por mês`], ["Café", text(d.cafe)], ["Moagem", text(d.moagem)], ["Despachar até", text(d.despacharAte)], ["Endereço", lines(d.endereco)]])
      + button(`${SITE}/admin/assinaturas`, "Abrir no painel"),
  }),

  admin_refund_failed: (d) => ({
    subject: `Devolver R$ ${plain(d.valor)} do pedido ${plain(d.numero)}`, preview: "O cliente cancelou e o valor não voltou sozinho.", look: TEAM, heading: "Uma devolução não saiu",
    body: p(`O cliente cancelou o pedido ${strong(text(d.numero))}, que já estava pago. O Stripe não fez a devolução de ${strong(`R$ ${text(d.valor)}`)}, e o dinheiro continua com a loja.`)
      + p("O pedido já saiu da fila de envio. Falta devolver o valor pelo painel do Stripe. No Pix, isso pode acontecer quando a conta ainda não tem saldo liberado."),
  }),

  admin_notification_failed: (d) => ({
    subject: "Um e-mail da loja não saiu", preview: "Reenvie pelo painel.", look: TEAM, heading: "Um e-mail não saiu",
    body: p("Reenvie pelo painel de assinaturas.")
      + facts([["Tipo", text(d.tipo)], ["Para", text(d.destinatario)], ["Erro", text(String(d.erro ?? "").slice(0, 300))]]) + button(`${SITE}/admin/assinaturas`, "Abrir no painel"),
  }),

  admin_reconciliation: (d) => ({
    subject: Number(d.planosParados) > 0 ? `Clube com problema no preço, resumo de ${plain(d.data)}` : `Assinaturas, resumo de ${plain(d.data)}`, preview: `${text(d.vencidas ?? 0)} com prazo vencido.`, look: TEAM, heading: "As assinaturas hoje",
    body: facts([["Ativas", text(d.ativas ?? 0)], ["Sem endereço", text(d.semEndereco ?? 0)], ["Para despachar", text(d.aDespachar ?? 0)], ["Prazo vencido", text(d.vencidas ?? 0)], ["Mensalidades sem pagamento", text(d.emAberto ?? 0)], ["Planos com problema no preço", text(d.planosParados ?? 0)], ["E-mails reenviados", text(d.acoes ?? 0)]])
      + (d.detalhes ? p(lines(d.detalhes)) : "") + button(`${SITE}/admin/assinaturas`, "Abrir no painel"),
  }),

  admin_ship_reminder: (d) => ({
    subject: `Despachar até ${plain(d.prazo) || "amanhã"}: ${plain(d.quantidade ?? 0)} do Clube`, preview: "Amanhã é o último dia.", look: TEAM, heading: "Amanhã é o último dia",
    body: p(`Estas entregas do Clube precisam sair até ${strong(text(d.prazo) || "amanhã")}:`) + p(lines(d.lista)) + button(`${SITE}/admin/assinaturas`, "Registrar o despacho"),
  }),
} satisfies Record<string, (data: EmailData) => Message | null>;

export type EmailType = keyof typeof TEMPLATES;

/** The eight characters that the customer types in the tracking page. */
function orderCode(d: EmailData): string {
  return text(String(d.orderId ?? "").slice(0, 8).toUpperCase());
}

function trackLink(code: string): string {
  return `${SITE}/rastreio?pedido=${encodeURIComponent(code)}`;
}

/** Null when the type, or the edition of the news, does not exist. */
export function renderEmail(type: string, data: EmailData = {}): Email | null {
  if (!Object.prototype.hasOwnProperty.call(TEMPLATES, type)) return null;
  const message: Message | null = TEMPLATES[type as EmailType](data);
  if (!message) return null;
  const { subject, preview, look, heading, body, leave } = message;
  const html = page({ title: escape(subject), preview, ...look, heading, body, leave });
  return { subject, html, text: plainText(html) };
}
