import { afterEach, describe, expect, it, vi } from "vitest";
import { nearbyStreets, searchStreet, segmentFor, segmentHas } from "./streetSearch";

const row = (cep: string, logradouro: string, complemento = "", bairro = "Centro") => ({ cep, logradouro, complemento, bairro, localidade: "Andradina", uf: "SP" });
const reply = (body: unknown) => {
  const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", request);
  return request;
};

describe("segmentHas", () => {
  it.each([
    ["de 612 a 1510 - lado par", "1000", true], ["de 612 a 1510 - lado par", "1001", false],
    ["até 296/297", "297", true], ["até 296/297", "300", false], ["de 1696/1697 ao fim", "2500", true],
    ["lado ímpar", "7", true], ["", "10", true], ["", "", false],
  ])("should tell if %s holds the house %s: %s", (range, house, expected) => {
    expect(segmentHas(range, house)).toBe(expected);
  });
});

describe("searchStreet", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should find the street typed without comma and ask only for its name", async () => {
    const request = reply([row("16901-040", "Rua Paes Leme", "até 999/1000"), row("16901-041", "Rua Paes Leme", "de 1001/1002 ao fim")]);
    const [street] = await searchStreet({ street: "paes leme 1382", city: "Andradina", state: "sp" });
    expect(String(request.mock.calls[0][0])).toBe("https://viacep.com.br/ws/SP/Andradina/paes%20leme/json/");
    expect(street).toMatchObject({ logradouro: "Rua Paes Leme", cidade: "Andradina", estado: "SP" });
    expect(segmentFor(street, "1382")?.cep).toBe("16901-041");
    expect(segmentFor(street, "")).toBeNull();
  });

  it("should put the exact name first and leave out single buildings", async () => {
    reply([row("16901-900", "Rua Bahia"), row("16901-020", "Rua Bahia de Todos os Santos"), row("16901-010", "Rua Bahia")]);
    const streets = await searchStreet({ street: "Rua Bahia", city: "Andradina", state: "SP" });
    expect(streets.map((street) => street.logradouro)).toEqual(["Rua Bahia", "Rua Bahia de Todos os Santos"]);
    expect(streets[0].segments.map((segment) => segment.cep)).toEqual(["16901-010"]);
  });

  it("should not call the service before there is enough to look for", async () => {
    const request = reply([]);
    await expect(searchStreet({ street: "Ru", city: "Andradina", state: "SP" })).resolves.toEqual([]);
    await expect(searchStreet({ street: "Rua Bahia", city: "", state: "SP" })).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });
});

describe("nearbyStreets", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should give the city, the state and the streets around a position", async () => {
    const request = reply({ features: [
      { properties: { type: "house", street: "Rua Acácio e Silva", city: "Andradina", state: "São Paulo", countrycode: "BR" } },
      { properties: { type: "street", name: "Rua Acácio e Silva", city: "Andradina", state: "São Paulo", countrycode: "BR" } },
      { properties: { type: "street", name: "Avenida Guanabara", city: "Andradina", state: "São Paulo", countrycode: "BR" } },
    ] });
    await expect(nearbyStreets({ latitude: -20.896612, longitude: -51.378912 })).resolves.toEqual({ cidade: "Andradina", estado: "SP", ruas: ["Rua Acácio e Silva", "Avenida Guanabara"] });
    expect(String(request.mock.calls[0][0])).toContain("lat=-20.8966&lon=-51.3789");
  });

  it("should refuse a place outside Brazil", async () => {
    reply({ features: [{ properties: { type: "street", name: "Main Street", city: "Austin", state: "Texas", countrycode: "US" } }] });
    await expect(nearbyStreets({ latitude: 30, longitude: -97 })).rejects.toThrow();
  });
});
