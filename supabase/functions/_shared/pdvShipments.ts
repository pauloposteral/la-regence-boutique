/** An order of the store or a month of the club, in the shape the "Loja online" screen of the LR PDV shows. Pure. */
import { missingForLabel, weightKg, type LabelItem, type Recipient } from "./melhorEnvio.ts";
import type { LabelRecord } from "./labelFlow.ts";

export type ShipmentKind = "pedido" | "clube";
export type ShipmentStage = "sem_endereco" | "despachar" | "etiqueta" | "enviado" | "problema";

export interface Shipment {
  tipo: ShipmentKind;
  id: string;
  numero: string;
  criadoEm: string;
  etapa: ShipmentStage;
  cliente: { nome: string; email: string; telefone: string };
  endereco: { rua: string; bairro: string; cidade: string; cep: string } | null;
  /** What the label needs and the customer did not give ("CPF", "celular"). */
  falta: string[];
  itens: { nome: string; detalhe: string; quantidade: number }[];
  total: number;
  pagamento: string;
  /** Service the customer chose at the store. */
  envio: { id: string | null; nome: string };
  despacharAte: string | null;
  mensagemPresente: string | null;
  rastreio: string | null;
  etiqueta: { status: LabelRecord["status"]; servico: string | null; custo: number | null; url: string | null; erro: string | null } | null;
}

export const GRINDS: Record<string, string> = {
  graos: "em grãos", grossa: "moagem grossa", media: "moagem média", fina: "moagem fina", extra_fina: "moagem extra fina",
};
export const CLUB_PACKS: Record<string, { label: string; packs: number }> = {
  mensal: { label: "Explorador", packs: 1 }, trimestral: { label: "Connoisseur", packs: 2 }, semestral: { label: "Sommelier", packs: 3 },
};
const CLUB_PACK_KG = 0.25;

type Json = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export interface OrderRow {
  id: string; order_number: number | null; created_at: string; status: string; total: number | string; metodo_pagamento: string | null;
  endereco_entrega: Json | null; email_visitante: string | null; presente: boolean | null; mensagem_presente: string | null; codigo_rastreamento: string | null;
  itens_pedido: { quantidade: number; preco_unitario: number | string; produtos: { nome: string; peso_padrao: number | null } | null; variantes: { moagem: string | null; peso: number | null } | null }[];
}
export interface CycleRow {
  id: string; numero: number; created_at: string; status: string; despachar_ate: string | null; codigo_rastreio: string | null;
  endereco_snapshot: Json | null; preferencias_snapshot: Json | null;
  assinaturas: { tipo: string; preco: number | string; moagem: string | null; telefone_contato: string | null; endereco_entrega: Json | null; produtos: { nome: string } | null } | null;
}
export interface Person { nome: string; email: string; telefone: string; cpf: string }

export function orderRecipient(order: OrderRow, person: Person | null): Recipient {
  const address = order.endereco_entrega ?? {};
  return {
    ...(address as Recipient),
    destinatario: text(address.destinatario) || text(address.nome) || person?.nome || "",
    email: text(address.email) || order.email_visitante || person?.email || "",
    telefone: text(address.telefone) || person?.telefone || "",
    cpf: text(address.cpf) || person?.cpf || "",
    estado: text(address.estado).toUpperCase(),
  };
}

export function cycleRecipient(cycle: CycleRow, person: Person | null): Recipient {
  const address = cycle.endereco_snapshot ?? cycle.assinaturas?.endereco_entrega ?? {};
  return {
    ...(address as Recipient),
    destinatario: text(address.destinatario) || person?.nome || "",
    email: person?.email || "",
    telefone: text(address.telefone) || text(cycle.assinaturas?.telefone_contato) || person?.telefone || "",
    cpf: text(address.cpf) || person?.cpf || "",
    estado: text(address.estado).toUpperCase(),
  };
}

export function orderItems(order: OrderRow): LabelItem[] {
  return order.itens_pedido.map((item) => {
    const grind = GRINDS[item.variantes?.moagem ?? ""];
    return {
      name: [item.produtos?.nome ?? "Produto", grind].filter(Boolean).join(", "), quantity: item.quantidade,
      unitValue: Number(item.preco_unitario), weightKg: weightKg(item.variantes?.peso ?? item.produtos?.peso_padrao),
    };
  });
}

export function cycleItems(cycle: CycleRow): LabelItem[] {
  const plan = CLUB_PACKS[cycle.assinaturas?.tipo ?? ""] ?? CLUB_PACKS.mensal;
  const taste = cycle.preferencias_snapshot ?? {};
  const coffee = taste.cafe_surpresa === true ? "Café surpresa do Clube" : text(taste.produto_nome) || cycle.assinaturas?.produtos?.nome || "Café do Clube";
  const grind = GRINDS[text(taste.moagem) || cycle.assinaturas?.moagem || ""];
  return [{ name: [coffee, grind].filter(Boolean).join(", "), quantity: plan.packs, unitValue: Number(cycle.assinaturas?.preco ?? 0) / plan.packs, weightKg: CLUB_PACK_KG }];
}

function addressOf(to: Recipient): Shipment["endereco"] {
  if (!to.logradouro) return null;
  const line = [`${to.logradouro}, ${to.numero || "s/n"}`, to.complemento].filter(Boolean).join(", ");
  return { rua: line, bairro: to.bairro ?? "", cidade: [to.cidade, to.estado].filter(Boolean).join(", "), cep: to.cep ?? "" };
}

function labelOf(record: LabelRecord | null): Shipment["etiqueta"] {
  return record && { status: record.status, servico: record.servico, custo: record.custo === null ? null : Number(record.custo), url: record.etiqueta_url, erro: record.erro };
}

/** A label that failed frees the parcel, so it does not count as having one. */
const hasLabel = (record: LabelRecord | null) => record !== null && record.status !== "falhou";
const itemsOf = (items: LabelItem[]) => items.map((item) => {
  const [name, ...detail] = item.name.split(", ");
  return { nome: name, detalhe: detail.join(", "), quantidade: item.quantity };
});

export function orderShipment(order: OrderRow, person: Person | null, label: LabelRecord | null): Shipment {
  const to = orderRecipient(order, person);
  const sent = ["enviado", "saiu_para_entrega", "entregue"].includes(order.status);
  const address = order.endereco_entrega ?? {};
  return {
    tipo: "pedido", id: order.id, numero: order.order_number ? String(order.order_number) : order.id.slice(0, 8).toUpperCase(), criadoEm: order.created_at,
    etapa: sent ? "enviado" : hasLabel(label) ? "etiqueta" : to.logradouro ? "despachar" : "sem_endereco",
    cliente: { nome: to.destinatario ?? "", email: to.email ?? "", telefone: to.telefone ?? "" },
    endereco: addressOf(to), falta: missingForLabel(to), itens: itemsOf(orderItems(order)), total: Number(order.total),
    pagamento: order.metodo_pagamento === "pix" ? "Pix" : "Cartão",
    envio: { id: text(address.frete_servico_id) || null, nome: text(address.frete_servico) || "A combinar" },
    despacharAte: null, mensagemPresente: order.presente ? order.mensagem_presente || "Embrulhar para presente" : null,
    rastreio: order.codigo_rastreamento || label?.codigo_rastreio || null, etiqueta: labelOf(label),
  };
}

export function cycleShipment(cycle: CycleRow, person: Person | null, label: LabelRecord | null): Shipment {
  const to = cycleRecipient(cycle, person);
  const plan = CLUB_PACKS[cycle.assinaturas?.tipo ?? ""];
  const sent = cycle.status === "shipped" || cycle.status === "delivered";
  return {
    tipo: "clube", id: cycle.id, numero: `Clube, mês ${cycle.numero}`, criadoEm: cycle.created_at,
    etapa: sent ? "enviado" : cycle.status === "problem" ? "problema" : hasLabel(label) ? "etiqueta" : to.logradouro ? "despachar" : "sem_endereco",
    cliente: { nome: to.destinatario ?? "", email: to.email ?? "", telefone: to.telefone ?? "" },
    endereco: addressOf(to), falta: missingForLabel(to), itens: itemsOf(cycleItems(cycle)), total: Number(cycle.assinaturas?.preco ?? 0),
    pagamento: `Plano ${plan?.label ?? "do Clube"}`, envio: { id: "1", nome: "Frete incluído" },
    despacharAte: cycle.despachar_ate, mensagemPresente: null,
    rastreio: cycle.codigo_rastreio || label?.codigo_rastreio || null, etiqueta: labelOf(label),
  };
}
