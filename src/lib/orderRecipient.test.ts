import { describe, expect, it } from "vitest";
import { buildDeliveryRecord, isValidCpf, isValidPhone } from "../../supabase/functions/_shared/orderRecipient";
import { maskCep, maskCpf, maskPhone } from "./masks";

const FORM = {
  nome: " Maria Silva ", email: "Maria@Example.invalid", telefone: "(18) 99999-0000", cpf: "529.982.247-25",
  cep: "16901-100", logradouro: "Av. Guanabara", numero: "2919", complemento: "", bairro: "Stella Maris", cidade: "Andradina", estado: "sp",
};
const SHIPPING = { id: "1", name: "Correios · PAC", days: "5 a 7 dias úteis" };

describe("isValidCpf", () => {
  it.each([["529.982.247-25", true], ["52998224725", true], ["529.982.247-24", false], ["111.111.111-11", false], ["123", false], [undefined, false]])(
    "should answer for %s", (cpf, expected) => expect(isValidCpf(cpf)).toBe(expected));
});

describe("isValidPhone", () => {
  it.each([["(18) 99999-0000", true], ["(18) 3722-0000", true], ["99999-0000", false], ["(08) 99999-0000", false]])(
    "should answer for %s", (phone, expected) => expect(isValidPhone(phone)).toBe(expected));
});

describe("buildDeliveryRecord", () => {
  it("should keep who receives, how to reach them and the chosen service", () => {
    expect(buildDeliveryRecord(FORM, SHIPPING)).toEqual({
      destinatario: "Maria Silva", email: "maria@example.invalid", telefone: "18999990000", cpf: "52998224725",
      cep: "16901100", logradouro: "Av. Guanabara", numero: "2919", complemento: null, bairro: "Stella Maris", cidade: "Andradina", estado: "SP",
      frete_servico_id: "1", frete_servico: "Correios · PAC", frete_prazo: "5 a 7 dias úteis",
    });
  });

  it("should accept an order from the previous page version, without phone and CPF", () => {
    const record = buildDeliveryRecord({ ...FORM, telefone: "", cpf: undefined }, SHIPPING);
    expect([record.telefone, record.cpf]).toEqual([null, null]);
  });

  it("should refuse a CPF with a wrong check digit", () => {
    expect(() => buildDeliveryRecord({ ...FORM, cpf: "529.982.247-24" }, SHIPPING)).toThrow(/CPF/);
  });

  it("should ignore anything that is not text", () => {
    expect(buildDeliveryRecord({ ...FORM, nome: { evil: true }, bairro: 7 }, SHIPPING)).toMatchObject({ destinatario: "", bairro: "" });
  });
});

describe("masks", () => {
  it("should format while typing", () => {
    expect(["5", "5299", "529982247", "52998224725"].map(maskCpf)).toEqual(["5", "529.9", "529.982.247", "529.982.247-25"]);
    expect(["16901", "16901100"].map(maskCep)).toEqual(["16901", "16901-100"]);
    expect(["1", "189", "1837220000", "18999990000"].map(maskPhone)).toEqual(["(1", "(18) 9", "(18) 3722-0000", "(18) 99999-0000"]);
  });
});
