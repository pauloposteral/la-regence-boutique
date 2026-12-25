export interface CepAddress {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
}

/** Address of a CEP; null when the CEP does not exist. Throws when the service is out of reach. */
export async function fetchCep(cep: string, signal?: AbortSignal): Promise<CepAddress | null> {
  const response = await fetch(`https://viacep.com.br/ws/${cep.replace(/\D/g, "")}/json/`, { signal });
  if (!response.ok) throw new Error(`ViaCEP respondeu ${response.status}`);
  const data = (await response.json()) as { erro?: unknown; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  if (data.erro) return null;
  return { logradouro: data.logradouro ?? "", bairro: data.bairro ?? "", cidade: data.localidade ?? "", estado: data.uf ?? "" };
}
