import { useEffect, useRef, useState } from "react";
import { fetchCep, type CepAddress } from "@/lib/viaCep";

export type CepStatus = "idle" | "loading" | "found" | "missing" | "offline";

export const CEP_MESSAGES: Record<CepStatus, string | undefined> = {
  idle: undefined,
  loading: "Buscando o endereço…",
  found: undefined,
  missing: "Não achamos este CEP. Confira ou preencha o endereço.",
  offline: "Não deu para buscar o CEP agora. Preencha o endereço.",
};

/**
 * Looks the address up as soon as the CEP has 8 digits.
 * An address that arrives already filled (saved address, step back) is not looked up again.
 */
export function useCepLookup(cep: string, alreadyFilled: boolean, onFound: (address: CepAddress) => void): CepStatus {
  const digits = cep.replace(/\D/g, "");
  const [status, setStatus] = useState<CepStatus>(alreadyFilled && digits.length === 8 ? "found" : "idle");
  const known = useRef(alreadyFilled ? digits : "");
  const found = useRef(onFound);
  found.current = onFound;

  useEffect(() => {
    if (digits.length !== 8) { setStatus("idle"); return; }
    if (known.current === digits) { setStatus("found"); return; }
    const controller = new AbortController();
    setStatus("loading");
    fetchCep(digits, controller.signal)
      .then((address) => {
        if (controller.signal.aborted) return;
        known.current = digits;
        setStatus(address ? "found" : "missing");
        if (address) found.current(address);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("[cep] busca", error);
        setStatus("offline");
      });
    return () => controller.abort();
  }, [digits]);

  return status;
}
