import { describe, expect, it } from "vitest";
import type { LabelRecord } from "../../supabase/functions/_shared/labelFlow";
import { cycleItems, cycleShipment, orderItems, orderShipment, type CycleRow, type OrderRow } from "../../supabase/functions/_shared/pdvShipments";
import { CLUB_PACKS } from "../../supabase/functions/_shared/pdvShipments";
import { CLUB_PLANS } from "./clubPlans";

const address = {
  destinatario: "Maria Silva", email: "maria@exemplo.com", telefone: "11912345678", cpf: "52998224725", cep: "01310100", logradouro: "Avenida Paulista",
  numero: "1000", complemento: "ap 12", bairro: "Bela Vista", cidade: "São Paulo", estado: "SP", frete_servico_id: "2", frete_servico: "Correios · SEDEX",
};
const order: OrderRow = {
  id: "11111111-aaaa", order_number: 1042, created_at: "2026-12-26T10:00:00Z", status: "pago", total: "109.09", metodo_pagamento: "pix", endereco_entrega: address,
  email_visitante: null, presente: false, mensagem_presente: null, codigo_rastreamento: null,
  itens_pedido: [{ quantidade: 2, preco_unitario: "44.90", produtos: { nome: "LR Caramelo 250 g", peso_padrao: 250 }, variantes: { moagem: "media", peso: 250 } }],
};
const cycle: CycleRow = {
  id: "c1", numero: 1, created_at: "2026-10-06T10:00:00Z", status: "ready_to_ship", despachar_ate: "2026-10-09", codigo_rastreio: null,
  endereco_snapshot: { ...address, cpf: undefined }, preferencias_snapshot: { moagem: "graos", cafe_surpresa: false, produto_nome: "LR Caramelo 250 g" },
  assinaturas: { tipo: "trimestral", preco: "109.00", moagem: "graos", telefone_contato: null, endereco_entrega: null, produtos: null },
};
const label = (status: LabelRecord["status"]): LabelRecord => ({ id: "e", status, me_order_id: "m", servico: "2", custo: 19.19, etiqueta_url: null, codigo_rastreio: "AN1BR", erro: null, updated_at: "" });

describe("orderShipment", () => {
  it("should show a paid order ready to be sent", () => {
    expect(orderShipment(order, null, null)).toMatchObject({
      numero: "1042", etapa: "despachar", falta: [], pagamento: "Pix", envio: { id: "2", nome: "Correios · SEDEX" }, itens: [{ nome: "LR Caramelo 250 g", detalhe: "moagem média", quantidade: 2 }],
      endereco: { rua: "Avenida Paulista, 1000, ap 12", cidade: "São Paulo, SP" },
    });
  });
  it("should never carry the CPF to the screen", () => expect(JSON.stringify(orderShipment(order, null, null))).not.toContain("52998224725"));
  it("should move on with the label and go back when the label fails", () => {
    expect(orderShipment(order, null, label("gerada")).etapa).toBe("etiqueta");
    expect(orderShipment(order, null, label("falhou")).etapa).toBe("despachar");
  });
  it("should say what is missing in an order of before", () => {
    const old = { ...order, endereco_entrega: { cep: "01310100", logradouro: "Rua A", numero: "1", bairro: "B", cidade: "C", estado: "SP" } };
    expect(orderShipment(old, null, null).falta).toEqual(["nome", "CPF", "celular"]);
    expect(orderShipment(old, { nome: "Ana", email: "a@b.com", telefone: "11912345678", cpf: "52998224725" }, null).falta).toEqual([]);
  });
  it("should keep the weight and the value of each item", () => expect(orderItems(order)).toEqual([{ name: "LR Caramelo 250 g, moagem média", quantity: 2, unitValue: 44.9, weightKg: 0.25 }]));
});

describe("cycleShipment", () => {
  it("should ask for the CPF the club does not collect", () => {
    expect(cycleShipment(cycle, null, null)).toMatchObject({ etapa: "despachar", falta: ["CPF"], pagamento: "Plano Connoisseur", numero: "Clube, mês 1", despacharAte: "2026-10-09" });
  });
  it("should send the packs of the plan", () => expect(cycleItems(cycle)).toEqual([{ name: "LR Caramelo 250 g, em grãos", quantity: 2, unitValue: 54.5, weightKg: 0.25 }]));
  it("should wait for the address", () => expect(cycleShipment({ ...cycle, status: "awaiting_address", endereco_snapshot: null }, null, null).etapa).toBe("sem_endereco"));
  it("should send as many packs as the store promises", () => {
    for (const plan of CLUB_PLANS) expect(CLUB_PACKS[plan.tipo]).toEqual({ label: plan.label, packs: plan.packs });
  });
});
