import type { CoffeeFact } from "./coffeeFacts.ts";

/**
 * The pieces of every e-mail of the store, in the colors of the LR Caramelo pack. Plain text in, HTML out.
 * WHY tables and inline styles: Gmail and Outlook drop most of the rest.
 */
export const SITE = "https://cafelaregence.com.br";
export const WHATSAPP = "https://wa.me/5518996540883";
const PICTURES = `${SITE}/images/email`;

const PAPER = "#f4f0e8";
const INK = "#33242a";
const TEXT = "#54423b";
const LABEL = "#ead299";
const PLUM = "#312038";
const LEAF = "#1b473b";
const NOTE = "#f7ecd3";
const GOLD = "#ef9d12";
const ON_GOLD = "#1e1323";
const LINK = "#7c4513";
const WAITING = "#e0d8ca";
/** WHY the fallbacks: Gmail does not load letters, and these are the narrow and heavy ones that phones and computers already have. */
const POSTER = "'La Regence Cartaz','AvenirNextCondensed-Heavy','HelveticaNeue-CondensedBlack',Impact,'Roboto Condensed','Arial Narrow',sans-serif";
const SANS = "Outfit,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";

/** Grounds of the opening. Each photo was shot on one of them, so picture and color are one piece. */
const TONES = {
  marigold: { ground: "#ef9d12", title: PLUM },
  leaf: { ground: LEAF, title: LABEL },
  plum: { ground: PLUM, title: LABEL },
  cherry: { ground: "#921c24", title: "#f3dfae" },
} as const;
export type EmailTone = keyof typeof TONES;
export type EmailPhoto = "xicara" | "cafeteira-italiana" | "prensa-francesa" | "cold-brew" | "ramo-de-cafe" | "verde-e-torrado";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** One line of text, with no markup in it. */
export const text = (value: unknown) => escape(String(value ?? "").trim());

/** Addresses and lists arrive with their lines separated by tags: keeps the lines and drops the tags. */
export const lines = (value: unknown) => String(value ?? "").split(/<br\s*\/?>|<\/div>|\n/i).map((line) => text(line.replace(/<[^>]*>/g, ""))).filter(Boolean).join("<br>");

/** Only addresses of the web are linked, so nothing else can be hidden behind a button. */
export const link = (value: unknown, fallback: string) => (/^https:\/\/[^\s"'<>]+$/.test(String(value ?? "")) ? escape(String(value)) : fallback);

export const p = (content: string) => `<p style="margin:0 0 16px;font:400 17px/1.5 ${SANS};color:${TEXT}">${content}</p>`;
export const strong = (content: string) => `<strong style="font-weight:600;color:${INK}">${content}</strong>`;
export const a = (href: string, label: string) => `<a href="${href}" style="color:${LINK};font-weight:600;text-decoration:underline">${label}</a>`;
export const h2 = (content: string) => `<h2 style="margin:30px 0 12px;font:700 28px/1.18 ${POSTER};color:${PLUM}">${content}</h2>`;
export const button = (href: string, label: string) =>
  `<p style="margin:24px 0 16px"><a href="${href}" style="display:inline-block;background:${GOLD};color:${ON_GOLD};text-decoration:none;padding:15px 30px;border-radius:999px;font:600 17px/1.3 ${SANS}">${label}</a></p>`;

const edge = (name: string) => `<img src="${PICTURES}/${name}.png" width="600" height="8" alt="" style="display:block;width:100%;height:8px;border:0">`;
const cell = `font:400 16px/1.4 ${SANS};color:${PLUM};vertical-align:top;text-align:left`;
/** WHY only in the values of an order: a tracking code or an address of e-mail is wider than the column of a small phone. */
const longWord = "overflow-wrap:anywhere;word-break:break-word";

/** The label of the pack: stamped edges and thin rules, around one real table. */
function label(caption: string, head: string, rows: string): string {
  const title = caption ? `<caption style="padding:0 0 10px;font:700 23px/1.2 ${POSTER};color:${PLUM};text-align:left">${caption}</caption>` : "";
  return `<div style="margin:22px 0 24px">${edge("etiqueta-cima")}<div style="background:${LABEL};padding:16px 20px 18px"><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-bottom:1px solid ${PLUM}">${title}${head}<tbody>${rows}</tbody></table></div>${edge("etiqueta-baixo")}</div>`;
}

/** Name and value, one pair per line. Pairs without a value are left out. */
export function facts(pairs: readonly (readonly [string, string])[], caption = ""): string {
  const rows = pairs.filter(([, value]) => value).map(([name, value], index) => {
    const rule = `border-top:1px solid ${index === 0 ? PLUM : "#c9b07c"}`;
    return `<tr><th scope="row" style="padding:10px 14px 10px 0;${rule};${cell};font-weight:600;width:36%">${name}</th><td style="padding:10px 0;${rule};${cell};${longWord}">${value}</td></tr>`;
  });
  return rows.length ? label(caption, "", rows.join("")) : "";
}

export interface EmailTable { caption: string; head: readonly string[]; rows: readonly (readonly string[])[] }

/** A number never goes to the next line without its unit. */
const tight = (value: string) => value.replace(/(\d) (g|ml|litros?)\b/g, "$1&nbsp;$2");

/** A table with a head, for recipes and comparisons. */
export function dataTable({ caption, head, rows }: EmailTable): string {
  const line = (values: readonly string[], rule: string, isHead = false) => `<tr>${values.map((value, index) => {
    const style = `padding:9px ${index === values.length - 1 ? 0 : 10}px 9px ${index === 0 ? 0 : 10}px;border-top:1px solid ${rule};${index ? "border-left:1px solid #c9b07c;" : ""}${cell}`;
    if (isHead) return `<th scope="col" style="${style};font-weight:600">${value}</th>`;
    return index === 0 ? `<th scope="row" style="${style};font-weight:600">${tight(value)}</th>` : `<td style="${style}">${tight(value)}</td>`;
  }).join("")}</tr>`;
  return label(caption, `<thead>${line(head, PLUM, true)}</thead>`, rows.map((row, index) => line(row, index === 0 ? PLUM : "#c9b07c")).join(""));
}

const STAGES = ["Pago", "Separado", "Enviado", "Entregue"] as const;

/** Where the order is, in four stretches. The words say it too, for who does not see the colors. */
export function progress(done: 1 | 2 | 3 | 4): string {
  const stretch = STAGES.map((name, index) => {
    const reached = index < done;
    return `<td width="25%" style="padding:0 ${index === 3 ? 0 : 3}px 0 ${index === 0 ? 0 : 3}px;font:${index === done - 1 ? 600 : 400} 14px/1.3 ${SANS};color:${reached ? PLUM : TEXT}"><div style="height:8px;border-radius:8px;background:${reached ? GOLD : WAITING};margin:0 0 7px;font-size:0;line-height:0">&nbsp;</div>${name}</td>`;
  });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px"><tr>${stretch.join("")}</tr></table>`;
}

/** "Did you know?": one fact about coffee, on the green of the leaves. */
export function curiosity(fact: CoffeeFact, title = "Você sabia?"): string {
  const more = fact.more ? `<br><a href="${SITE}${fact.more.path}" style="display:inline-block;margin-top:8px;color:${LINK};font-weight:600;text-decoration:underline">${fact.more.label}</a>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 22px;background:${NOTE};border-radius:18px"><tr>
<td width="72" style="padding:18px 0 18px 16px;vertical-align:top"><img src="${PICTURES}/icone-${fact.icon}.png" width="60" height="60" alt="" style="display:block;border:0"></td>
<td style="padding:18px 20px 20px 14px;font:400 16px/1.45 ${SANS};color:${TEXT}"><h2 style="margin:0 0 5px;font:700 23px/1.2 ${POSTER};color:${PLUM}">${title}</h2>${fact.text}${more}</td></tr></table>`;
}

export interface Card { title: string; text: string; href: string; photo: string }

/** Photos side by side, each one leading somewhere. */
export function cards(items: readonly Card[]): string {
  const width = Math.floor(100 / items.length);
  const column = ({ title, text: line, href, photo }: Card, index: number) =>
    `<td width="${width}%" style="padding:${index ? "0 0 0 8px" : "0 8px 0 0"};vertical-align:top;font:400 15px/1.35 ${SANS};color:${TEXT}"><a href="${href}" style="color:${INK};text-decoration:none"><img src="${PICTURES}/${photo}.jpg" width="260" alt="" style="display:block;width:100%;height:auto;border:0;border-radius:14px"><strong style="display:block;margin:10px 0 2px;font:700 19px/1.15 ${POSTER};color:${INK}">${title}</strong>${line}</a></td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 10px"><tr>${items.map(column).join("")}</tr></table>`;
}

export interface PageOptions {
  title: string;
  /** What the inbox shows beside the subject. */
  preview: string;
  tone: EmailTone;
  photo?: EmailPhoto;
  heading: string;
  body: string;
  /** News carry the way out; the e-mails of an order do not need one. */
  leave?: string;
}

export function page({ title, preview, tone, photo, heading, body, leave }: PageOptions): string {
  const { ground, title: onGround } = TONES[tone];
  const footLink = `color:${LABEL};text-decoration:underline`;
  return `<!doctype html><html lang="pt-BR" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${title}</title>
<style>@font-face{font-family:'La Regence Cartaz';font-weight:100 900;src:url('${SITE}/fonts/la-regence-cartaz.woff2') format('woff2')}@media (max-width:480px){.lr-in{padding-left:20px!important;padding-right:20px!important}.lr-h1{font-size:42px!important}}</style></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preview}</div>
<div lang="pt-BR" dir="ltr"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;background:${PAPER}"><tr><td align="center" style="padding:18px 10px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;table-layout:fixed;background:#ffffff;border-radius:22px;overflow:hidden;text-align:left">
<tr><td align="center" bgcolor="${PLUM}" style="background:${PLUM};padding:16px 20px 12px"><a href="${SITE}"><img src="${SITE}/images/logo-laregence-email.png?v=2" width="110" height="95" alt="Café La Regence, ir para a loja" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="${ground}" style="background:${ground}"><div class="lr-in" style="padding:28px 32px ${photo ? 6 : 28}px"><h1 class="lr-h1" style="margin:0;font:700 50px/1.12 ${POSTER};text-transform:uppercase;color:${onGround}">${heading}</h1></div>
${photo ? `<img src="${PICTURES}/${photo}.jpg" width="600" alt="" style="display:block;width:100%;height:auto;border:0">` : ""}</td></tr>
<tr><td class="lr-in" style="padding:28px 32px 30px">${body}</td></tr>
<tr><td style="padding:0;font-size:0;line-height:0">${edge("rodape-cima")}</td></tr>
<tr><td class="lr-in" bgcolor="${PLUM}" style="background:${PLUM};padding:18px 32px 26px;font:400 15px/1.65 ${SANS};color:#efe7dc">Café La Regence, Av. Guanabara, 2919, Andradina, SP<br><a href="${WHATSAPP}" style="${footLink}">WhatsApp (18) 99654-0883</a>, <a href="${SITE}" style="${footLink}">cafelaregence.com.br</a>${leave ? `<br>Você recebe este e-mail porque se inscreveu na loja. <a href="${leave}" style="${footLink}">Não quero mais receber</a>` : ""}</td></tr>
</table></td></tr></table></div></body></html>`;
}

const DECODED: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** The same message without HTML, for readers that ask for plain text and for the spam filters that look for it. */
export function plainText(html: string): string {
  return html
    .replace(/<head>[\s\S]*?<\/head>/, "").replace(/<div style="display:none[\s\S]*?<\/div>/, "")
    .replace(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_all, href: string, inner: string) => { const words = inner.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); return words ? `${words} (${href})` : ""; })
    .replace(/<\/(th|td)>\s*<t/g, "</$1>: <t").replace(/<br\s*\/?>|<\/(p|h1|h2|tr|caption|div)>/g, "\n").replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => DECODED[entity])
    .split("\n").map((line) => line.replace(/\s+/g, " ").replace(/^[: ]+|[: ]+$/g, "").trim()).filter(Boolean).join("\n");
}
