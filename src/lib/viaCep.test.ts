import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCep } from "./viaCep";

const VIACEP = { cep: "16901-100", logradouro: "Avenida Guanabara", bairro: "Stella Maris", localidade: "Andradina", uf: "SP" };
const BRASILAPI = { cep: "16901100", street: "Avenida Guanabara", neighborhood: "Stella Maris", city: "Andradina", state: "SP" };
const ADDRESS = { logradouro: "Avenida Guanabara", bairro: "Stella Maris", cidade: "Andradina", estado: "SP" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function services(answer: (service: "viacep" | "brasilapi") => Promise<Response>) {
  const request = vi.fn((url: RequestInfo | URL) => answer(String(url).includes("viacep") ? "viacep" : "brasilapi"));
  vi.stubGlobal("fetch", request);
  return request;
}

describe("fetchCep", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("should answer with the first service and leave the second one alone", async () => {
    const request = services(async () => json(VIACEP));
    await expect(fetchCep("16901-100")).resolves.toEqual(ADDRESS);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("should ask the second service at once when the first one fails", async () => {
    services(async (service) => service === "viacep" ? json({}, 503) : json(BRASILAPI));
    await expect(fetchCep("16901100")).resolves.toEqual(ADDRESS);
  });

  it("should not wait for a slow first service", async () => {
    vi.useFakeTimers();
    services((service) => service === "viacep" ? new Promise(() => {}) : Promise.resolve(json(BRASILAPI)));
    const found = fetchCep("16901100");
    await vi.advanceTimersByTimeAsync(1500);
    await expect(found).resolves.toEqual(ADDRESS);
  });

  it("should return null when the CEP does not exist", async () => {
    services(async (service) => service === "viacep" ? json({ erro: "true" }) : json({ name: "CepPromiseError" }, 404));
    await expect(fetchCep("00000000")).resolves.toBeNull();
  });

  it("should reject when no service answers", async () => {
    services(async () => { throw new TypeError("offline"); });
    await expect(fetchCep("16901100")).rejects.toThrow();
  });

  it("should not accept the address of another CEP", async () => {
    services(async (service) => service === "viacep" ? json({ ...VIACEP, cep: "01001-000" }) : json(BRASILAPI));
    await expect(fetchCep("16901100")).resolves.toEqual(ADDRESS);
  });
});
