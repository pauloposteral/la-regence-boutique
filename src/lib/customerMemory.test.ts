import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_FORM } from "@/components/checkout/types";
import { forgetCustomer, isRememberedHere, recallCustomer, rememberCustomer } from "./customerMemory";

const FORM = { ...EMPTY_FORM, nome: "Cliente Teste", email: "teste@example.invalid", telefone: "(18) 99999-0000", cpf: "529.982.247-25", cep: "16901-100", logradouro: "Avenida Guanabara", numero: "2919", bairro: "Stella Maris", cidade: "Andradina", estado: "SP" };

describe("customerMemory", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.useRealTimers(); });

  it("should give back the name, the contact and the address", () => {
    rememberCustomer(FORM, "device");
    expect(recallCustomer()).toMatchObject({ nome: "Cliente Teste", cep: "16901-100", numero: "2919" });
  });
  it("should never write the CPF on the device", () => {
    rememberCustomer(FORM, "device");
    expect(JSON.stringify({ ...localStorage })).not.toContain("529");
    expect(recallCustomer()).not.toHaveProperty("cpf");
  });
  it("should forget when asked to", () => {
    rememberCustomer(FORM, "device");
    forgetCustomer();
    expect(recallCustomer()).toBeNull();
  });
  it("should forget by itself after six months", () => {
    vi.useFakeTimers({ now: new Date("2026-01-01") });
    rememberCustomer(FORM, "device");
    vi.setSystemTime(new Date("2026-07-15"));
    expect(recallCustomer()).toBeNull();
  });
  it("should keep what was typed only for this visit when nobody asked to be remembered", () => {
    rememberCustomer({ ...FORM, numero: "10" }, "visit");
    expect(recallCustomer()).toMatchObject({ numero: "10" });
    expect(localStorage).toHaveLength(0);
    expect(isRememberedHere()).toBe(false);
    rememberCustomer(FORM, "device");
    expect(isRememberedHere()).toBe(true);
    expect(recallCustomer()).toMatchObject({ numero: "10" });
  });
  it.each(["visit", "device"] as const)("keeps %s data separate for the guest and each account", (place) => {
    rememberCustomer(FORM, place, "first");
    expect(recallCustomer("first")).toMatchObject({ nome: FORM.nome });
    expect(recallCustomer("second")).toBeNull();
    expect(recallCustomer()).toBeNull();
    expect(isRememberedHere("second")).toBe(false);
    rememberCustomer({ ...FORM, nome: "Visitante" }, place);
    forgetCustomer("first");
    expect(recallCustomer("first")).toBeNull();
    expect(recallCustomer()).toMatchObject({ nome: "Visitante" });
  });
  it("does not restore legacy records whose owner cannot be identified", () => {
    localStorage.setItem("lr-comprador", JSON.stringify({ savedAt: Date.now(), nome: FORM.nome }));
    expect(recallCustomer()).toBeNull();
    expect(recallCustomer("first")).toBeNull();
  });
  it("should ignore something that is not ours", () => {
    localStorage.setItem("lr-comprador-guest-v2", "{oops");
    expect(recallCustomer()).toBeNull();
    localStorage.setItem("lr-comprador-guest-v2", JSON.stringify({ savedAt: Date.now(), nome: 7, cep: "16901-100" }));
    expect(recallCustomer()).toEqual({ cep: "16901-100" });
  });
});
