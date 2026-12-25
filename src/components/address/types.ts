import type { CheckoutForm } from "@/components/checkout/types";

export type Address = Pick<CheckoutForm, "cep" | "logradouro" | "numero" | "complemento" | "bairro" | "cidade" | "estado">;
export type UpdateAddress = (patch: Partial<Address>) => void;

export const BRAZIL_STATES = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"] as const;
