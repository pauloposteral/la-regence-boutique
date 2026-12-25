/**
 * Every e-mail of the store, in the look of the site: paper, ink, thin lines and one dark button.
 * Pure text in, HTML out, so it is tested without Deno. Everything that comes from outside is escaped here.
 */
export type EmailData = Record<string, unknown>;
export interface Email { subject: string; html: string }

const SITE = "https://cafelaregence.com.br";
const WHATSAPP = "https://wa.me/5518996540883";
const LOGO = { url: `${SITE}/images/logo-laregence-email.png`, width: 104, height: 91 };
const INK = "#32251c";
const TEXT = "#504036";
const RULE = "#e9e2d8";
const PAPER = "#faf8f5";
const BRONZE = "#6d4e27";
const BUTTON = "#c4a164";
const ON_BUTTON = "#201710";
const SERIF = "'Playfair Display',Georgia,'Times New Roman',serif";
const SANS = "Outfit,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** One line of text, with no markup in it. */
const text = (value: unknown) => escape(String(value ?? "").trim());

/** Addresses and lists arrive with their lines separated by tags: keeps the lines and drops the tags. */
const lines = (value: unknown) => String(value ?? "").split(/<br\s*\/?>|<\/div>|\n/i).map((line) => text(line.replace(/<[^>]*>/g, ""))).filter(Boolean).join("<br>");

/** Only addresses of the web are linked, so nothing else can be hidden behind a button. */
const link = (value: unknown, fallback: string) => (/^https:\/\/[^\s"'<>]+$/.test(String(value ?? "")) ? escape(String(value)) : fallback);

const h1 = (content: string) => `<h1 style="margin:0;font:400 34px/1.08 ${SERIF};letter-spacing:-.02em;color:${INK}">${content}</h1>`;
const p = (content: string) => `<p style="margin:14px 0 0;font:400 17px/1.5 ${SANS};color:${TEXT}">${content}</p>`;
const strong = (content: string) => `<strong style="font-weight:600;color:${INK}">${content}</strong>`;
const button = (href: string, label: string) =>
  `<p style="margin:26px 0 0"><a href="${href}" style="display:inline-block;background:${BUTTON};color:${ON_BUTTON};text-decoration:none;padding:15px 30px;border-radius:999px;font:600 16px/1.3 ${SANS}">${label}</a></p>`;

/** Name and value, one pair per line. Pairs without a value are left out. */
function facts(pairs: [string, string][]): string {
  const rows = pairs.filter(([, value]) => value).map(([label, value]) =>
    `<tr><td style="padding:11px 16px 11px 0;border-bottom:1px solid ${RULE};font:400 16px/1.4 ${SANS};color:${BRONZE};vertical-align:top;white-space:nowrap">${label}</td><td style="padding:11px 0;border-bottom:1px solid ${RULE};font:500 16px/1.4 ${SANS};color:${INK};text-align:right">${value}</td></tr>`);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border-top:1px solid ${RULE};border-collapse:collapse">${rows.join("")}</table>`;
}

function page(title: string, preview: string, body: string): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:28px 20px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;text-align:left"><tr><td>
<a href="${SITE}"><img src="${LOGO.url}" width="${LOGO.width}" height="${LOGO.height}" alt="Café La Regence" style="display:block;border:0;margin:0 0 22px -4px"></a>
${body}
<p style="margin:38px 0 0;padding-top:16px;border-top:1px solid ${RULE};font:400 14px/1.6 ${SANS};color:${BRONZE}">Café La Regence, Av. Guanabara, 2919, Andradina, SP<br><a href="${WHATSAPP}" style="color:${BRONZE}">WhatsApp (18) 99654-0883</a>, <a href="${SITE}" style="color:${BRONZE}">cafelaregence.com.br</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

const SIGNATURE = p(`Respeita o grão.<br>${strong("Paulo, Café La Regence")}`);

const email = (subject: string, preview: string, body: string): Email => ({ subject, html: page(escape(subject), preview, body) });
/** Subjects are plain text: no line breaks, and no escaping, which the inbox would show. */
const plain = (value: unknown) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();

const TEMPLATES = {
  newsletter_confirm: (d: EmailData) =>
    email("Confirme a sua inscrição", "Falta um toque para receber as novidades da torrefação.",
      h1("Confirme a sua inscrição") + p("Falta um toque para você receber dicas de preparo e o aviso de café novo. Se não foi você, é só ignorar.")
      + button(`${SITE}/newsletter/confirmar?token=${encodeURIComponent(plain(d.token))}`, "Confirmar inscrição")),

  order_confirmation: (d: EmailData) => {
    const code = orderCode(d);
    return email(`Pedido ${code} confirmado`, "O pagamento caiu. O café já entrou na fila.",
      h1("Seu pedido está confirmado") + p("O pagamento caiu e o café já entrou na fila. O código de rastreio chega aqui no dia do envio.")
      + facts([["Código do pedido", code], ["Total", `R$ ${text(d.total)}`], ["Pagamento", text(d.paymentMethod)]]) + button(trackLink(code), "Acompanhar o pedido"));
  },

  order_pending: (d: EmailData) => {
    const code = orderCode(d);
    return email("Seu café está separado", "O pagamento não terminou. Dá para refazer em um minuto.",
      h1("Seu café está separado") + p(`O pagamento do pedido ${strong(code)} não terminou. Se ainda quiser, é só refazer: o Pix vence em pouco tempo, e o novo sai na hora.`)
      + button(`${SITE}/cafes`, "Voltar para a loja") + p(`Se algo deu errado, <a href="${WHATSAPP}" style="color:${BRONZE}">fale com a gente no WhatsApp</a>.`));
  },

  order_shipped: (d: EmailData) => {
    const code = orderCode(d);
    return email(`Seu café saiu (pedido ${code})`, "O pacote já está com a transportadora.",
      h1("Seu café está a caminho") + p("O pacote já está com a transportadora.")
      + facts([["Código do pedido", code], ["Transportadora", text(d.carrier)], ["Rastreio", text(d.trackingCode)]]) + button(link(d.trackingUrl, trackLink(code)), "Rastrear a entrega"));
  },

  order_delivered: (d: EmailData) =>
    email(`Pedido ${orderCode(d)} entregue`, "Conte como ficou na xícara.",
      h1("Seu café chegou") + p("Que ele renda boas xícaras. Depois de provar, conte na página do café como ficou: isso ajuda quem ainda está escolhendo.")
      + button(`${SITE}/cafes`, "Contar como ficou")),

  status_update: (d: EmailData) => {
    const code = orderCode(d);
    return email(`Novidade no pedido ${code}`, plain(d.status), h1(text(d.status) || "Seu pedido andou")
      + facts([["Código do pedido", code], ["Rastreio", text(d.trackingCode)]]) + button(trackLink(code), "Acompanhar o pedido"));
  },

  review_request: (d: EmailData) =>
    email("Como ficou o seu café?", "Uma linha sua ajuda quem está escolhendo.",
      h1("Como ficou o seu café?") + p(`${d.name ? `${text(d.name)}, faz` : "Faz"} alguns dias que o pedido ${strong(orderCode(d))} chegou. Uma linha sua na página do café ajuda quem ainda está escolhendo.`)
      + button(`${SITE}/cafes`, "Avaliar o café")),

  back_in_stock: (d: EmailData) =>
    email(`${plain(d.produtoNome) || "Seu café"} voltou`, "Você pediu para avisar.",
      h1(`${text(d.produtoNome) || "Seu café"} voltou`) + p("Você pediu para avisar, e ele já está na loja de novo. Este é o único e-mail deste aviso.")
      + button(`${SITE}/cafe/${encodeURIComponent(plain(d.slug))}`, "Ver o café")),

  subscription_confirmed: (d: EmailData) =>
    email("Sua assinatura está confirmada", `Plano ${text(d.plano)}. Seu café sai até ${text(d.despacharAte) || "3 dias úteis"}.`,
      h1(d.enderecoRecebido ? "Endereço recebido" : `Bem-vindo ao Clube${d.nome ? `, ${text(d.nome)}` : ""}`)
      + p(`${d.enderecoRecebido ? "Agora sim: o" : "O pagamento caiu e o"} seu café sai de Andradina até ${strong(text(d.despacharAte) || "3 dias úteis")}. O código de rastreio chega por aqui.`)
      + facts([["Plano", `${text(d.plano)}, R$ ${text(d.valor)} por mês`], ["Café", text(d.cafe) || "Surpresa do mês"], ["Moagem", text(d.moagem)], ["Próxima cobrança", text(d.proximaCobranca)], ["Entrega", lines(d.endereco)]])
      + button(`${SITE}/conta?tab=assinatura`, "Ver minha assinatura") + SIGNATURE),

  subscription_address_needed: (d: EmailData) =>
    email(d.lembrete ? "Seu café espera um endereço" : "Falta só o endereço do seu café", "Leva um minuto.",
      h1(`${d.nome ? `${text(d.nome)}, falta` : "Falta"} só o endereço`)
      + p(`A sua assinatura ${strong(text(d.plano))} está ativa e o pagamento, confirmado. Só não temos para onde mandar o café.`)
      + button(link(d.link, `${SITE}/assinatura/endereco`), "Informar o endereço") + p("Depois disso ele sai em até 3 dias úteis, com rastreio. Se preferir, responda este e-mail com o endereço completo e o CEP.") + SIGNATURE),

  subscription_shipped: (d: EmailData) =>
    email("O café do mês saiu", `Rastreio ${text(d.codigoRastreio)}`,
      h1("O café do mês está a caminho") + p("Uma dica: café recém-torrado gosta de descansar uns dias. Quando chegar, vai estar no ponto.")
      + facts([["Transportadora", text(d.transportadora)], ["Rastreio", text(d.codigoRastreio)], ["Entrega", lines(d.endereco)]])
      + button(link(d.urlRastreio, `${SITE}/conta?tab=assinatura`), "Rastrear a entrega") + SIGNATURE),

  admin_new_order: (d: EmailData) =>
    email(`Pedido novo ${orderCode(d)}, R$ ${plain(d.total)}`, "Pago, pronto para separar.",
      h1("Pedido novo, já pago") + facts([["Pedido", orderCode(d)], ["Cliente", text(d.customerName)], ["E-mail", text(d.customerEmail)], ["Total", `R$ ${text(d.total)}`], ["Pagamento", text(d.paymentMethod)], ["Itens", text(d.itemCount)]])
      + button(`${SITE}/admin/pedidos`, "Abrir no painel")),

  admin_new_subscription: (d: EmailData) =>
    email(`Assinatura nova: ${plain(d.nome) || plain(d.email) || "cliente"}, ${plain(d.plano)}, R$ ${plain(d.valor)} por mês`, d.endereco ? "Com endereço." : "Sem endereço.",
      h1("Assinatura nova, já paga") + (d.endereco ? "" : p(strong("Está sem endereço. O cliente já recebeu o pedido por e-mail.")))
      + facts([["Cliente", text(d.nome)], ["E-mail", text(d.email)], ["Telefone", text(d.telefone)], ["Plano", `${text(d.plano)}, R$ ${text(d.valor)} por mês`], ["Café", text(d.cafe)], ["Moagem", text(d.moagem)], ["Despachar até", text(d.despacharAte)], ["Endereço", lines(d.endereco)]])
      + button(`${SITE}/admin/assinaturas`, "Abrir no painel")),

  admin_notification_failed: (d: EmailData) =>
    email("Um e-mail da loja não saiu", "Reenvie pelo painel.",
      h1("Um e-mail não saiu") + p("Reenvie pelo painel de assinaturas.")
      + facts([["Tipo", text(d.tipo)], ["Para", text(d.destinatario)], ["Erro", text(String(d.erro ?? "").slice(0, 300))]]) + button(`${SITE}/admin/assinaturas`, "Abrir no painel")),

  admin_reconciliation: (d: EmailData) =>
    email(`Assinaturas, resumo de ${plain(d.data)}`, `${text(d.vencidas ?? 0)} com prazo vencido.`,
      h1("As assinaturas hoje") + facts([["Ativas", text(d.ativas ?? 0)], ["Sem endereço", text(d.semEndereco ?? 0)], ["Para despachar", text(d.aDespachar ?? 0)], ["Prazo vencido", text(d.vencidas ?? 0)], ["Mensalidades sem pagamento", text(d.emAberto ?? 0)], ["E-mails reenviados", text(d.acoes ?? 0)]])
      + (d.detalhes ? p(lines(d.detalhes)) : "") + button(`${SITE}/admin/assinaturas`, "Abrir no painel")),

  admin_ship_reminder: (d: EmailData) =>
    email(`Despachar até ${plain(d.prazo) || "amanhã"}: ${plain(d.quantidade ?? 0)} do Clube`, "Amanhã é o último dia.",
      h1("Amanhã é o último dia") + p(`Estas entregas do Clube precisam sair até ${strong(text(d.prazo) || "amanhã")}:`) + p(lines(d.lista))
      + button(`${SITE}/admin/assinaturas`, "Registrar o despacho")),
} satisfies Record<string, (data: EmailData) => Email>;

export type EmailType = keyof typeof TEMPLATES;

/** The eight characters that the customer types in the tracking page. */
function orderCode(d: EmailData): string {
  return text(String(d.orderId ?? "").slice(0, 8).toUpperCase());
}

function trackLink(code: string): string {
  return `${SITE}/rastreio?pedido=${encodeURIComponent(code)}`;
}

/** Null when the type does not exist. */
export function renderEmail(type: string, data: EmailData = {}): Email | null {
  return Object.prototype.hasOwnProperty.call(TEMPLATES, type) ? TEMPLATES[type as EmailType](data) : null;
}
