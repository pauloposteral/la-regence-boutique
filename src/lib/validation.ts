import { z } from "zod";
import { isValidCpf, isValidPhone } from "../../supabase/functions/_shared/orderRecipient";

const required = (message: string) => z.string().trim().min(1, message);

export const emailSchema = z.string().trim().email("Confira o e-mail");

/** Step 1: who buys and receives. Phone and CPF are asked because the carrier needs them on the label. */
export const customerSchema = z.object({
  nome: z.string().trim().min(2, "Escreva seu nome").refine((v) => v.split(/\s+/).length > 1, "Escreva nome e sobrenome"),
  email: emailSchema,
  telefone: z.string().refine(isValidPhone, "Telefone com DDD, por exemplo (18) 99999-9999"),
  cpf: z.string().refine(isValidCpf, "CPF inválido, confira os números"),
});

/** Step 2: where it goes. */
export const addressSchema = z.object({
  cep: z.string().refine((v) => v.replace(/\D/g, "").length === 8, "CEP com 8 números"),
  logradouro: required("Escreva a rua"),
  numero: required("Número, ou s/n"),
  complemento: z.string().optional(),
  bairro: required("Escreva o bairro"),
  cidade: required("Escreva a cidade"),
  estado: z.string().trim().length(2, "UF com 2 letras"),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.errors) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}
