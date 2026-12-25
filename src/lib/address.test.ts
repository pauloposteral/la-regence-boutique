import { describe, expect, it } from "vitest";
import { houseNumber, parseAddress, splitStreet } from "./address";

describe("splitStreet", () => {
  it.each([
    ["Avenida Paulista, 1000 apto 12", { street: "Avenida Paulista", number: "1000", complement: "apto 12" }],
    ["R. das Flores, 45 A", { street: "R. das Flores", number: "45A", complement: "" }],
    ["Rua Sem Fim, s/n", { street: "Rua Sem Fim", number: "S/N", complement: "" }],
    ["Rua Paranapanema", { street: "Rua Paranapanema", number: "", complement: "" }],
  ])("should separate street, number and complement of %s", (line, parts) => {
    expect(splitStreet(line)).toEqual(parts);
  });
});

describe("parseAddress", () => {
  it("should read a whole address pasted from a message", () => {
    expect(parseAddress("Rua das Acácias, 120, casa 2 - Centro, Andradina - SP, CEP 16901-010")).toEqual({ cep: "16901-010", number: "120", complement: "casa 2" });
  });
  it("should ignore a text without a CEP", () => {
    expect(parseAddress("Rua das Acácias, 120")).toBeNull();
    expect(parseAddress("(18) 99999-0000")).toBeNull();
  });
});

describe("houseNumber", () => {
  it("should find the number that the phone wrote together with the street", () => {
    expect(houseNumber("Rua Acácio e Silva, 785", "Rua Acácio e Silva")).toBe("785");
    expect(houseNumber("R. Acacio e Silva 785", "Rua Acácio e Silva")).toBe("785");
  });
  it("should not take a number that belongs to the name of the street", () => {
    expect(houseNumber("Rua 15", "Rua 15")).toBe("");
    expect(houseNumber("Avenida Guanabara", "Avenida Guanabara")).toBe("");
  });
});
