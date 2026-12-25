export interface CepAddress {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
}

/** ViaCEP calls the city "localidade"; BrasilAPI answers in English. */
interface CepReply {
  erro?: unknown;
  cep?: string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  street?: string | null;
  neighborhood?: string | null;
  city?: string;
  state?: string;
}

/** The second service only enters when the first one fails or takes longer than this. */
const PATIENCE_MS = 1500;
const DEADLINE_MS = 10_000;

async function ask(url: string, digits: string, signal: AbortSignal): Promise<CepAddress | null> {
  const response = await fetch(url, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`CEP: o serviço respondeu ${response.status}`);
  const data = (await response.json()) as CepReply;
  if (data.erro) return null;
  const address = { logradouro: data.logradouro ?? data.street ?? "", bairro: data.bairro ?? data.neighborhood ?? "", cidade: data.localidade ?? data.city ?? "", estado: data.uf ?? data.state ?? "" };
  if ((data.cep ?? digits).replace(/\D/g, "") !== digits || !address.cidade || !/^[A-Z]{2}$/.test(address.estado)) throw new Error("CEP: resposta sem o endereço pedido");
  return address;
}

/** The first address that arrives. Null when a service answered that the CEP does not exist and none found it. */
function firstAddress(attempts: Promise<CepAddress | null>[]): Promise<CepAddress | null> {
  return new Promise((resolve, reject) => {
    let left = attempts.length;
    let missing = false;
    let failure: unknown;
    const finish = () => { if (--left === 0) { if (missing) resolve(null); else reject(failure); } };
    attempts.forEach((attempt) => attempt.then(
      (address) => { if (address) resolve(address); else { missing = true; finish(); } },
      (error: unknown) => { failure = error; finish(); },
    ));
  });
}

/** Address of a CEP; null when the CEP does not exist. Throws when both services are out of reach. */
export async function fetchCep(cep: string, signal?: AbortSignal): Promise<CepAddress | null> {
  const digits = cep.replace(/\D/g, "");
  const control = new AbortController();
  const stop = () => control.abort();
  signal?.addEventListener("abort", stop, { once: true });
  const deadline = setTimeout(stop, DEADLINE_MS);
  let patience: ReturnType<typeof setTimeout> | undefined;
  try {
    const first = ask(`https://viacep.com.br/ws/${digits}/json/`, digits, control.signal);
    const quick = await Promise.race([
      first.catch(() => null),
      new Promise<null>((resolve) => { patience = setTimeout(() => resolve(null), PATIENCE_MS); }),
    ]);
    if (quick) return quick;
    return await firstAddress([first, ask(`https://brasilapi.com.br/api/cep/v2/${digits}`, digits, control.signal)]);
  } finally {
    clearTimeout(deadline);
    clearTimeout(patience);
    signal?.removeEventListener("abort", stop);
    stop();
  }
}
