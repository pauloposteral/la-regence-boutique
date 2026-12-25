/** Who receives the order and how it travels. Shared by the checkout page and by the payment function. */

const MAX_TEXT = 160;

export function onlyDigits(value: unknown): string {
  return typeof value === "string" ? value.replace(/\D/g, "") : "";
}

/** CPF with both check digits verified; repeated digits (111.111.111-11) are refused. */
export function isValidCpf(value: unknown): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  const checkDigit = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i += 1) sum += Number(digits[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10;
  };
  return checkDigit(9) === Number(digits[9]) && checkDigit(10) === Number(digits[10]);
}

/** Brazilian phone with area code: 10 digits (landline) or 11 (mobile). */
export function isValidPhone(value: unknown): boolean {
  return /^[1-9]\d\d{8,9}$/.test(onlyDigits(value));
}

const text = (value: unknown): string => (typeof value === "string" ? value.trim().slice(0, MAX_TEXT) : "");

export interface ShippingChoice {
  id: string | null;
  name: string;
  days: string | null;
}

/**
 * Record saved in `pedidos.endereco_entrega` (jsonb).
 * WHY: the order used to keep the address only, so the name, the phone and the CPF that the carrier
 * asks for were lost after the payment. Address keys keep their old names; the new ones are added.
 */
export function buildDeliveryRecord(form: Record<string, unknown>, shipping: ShippingChoice) {
  const cpf = onlyDigits(form.cpf);
  if (cpf && !isValidCpf(cpf)) throw new Error("CPF inválido. Confira os números.");
  return {
    destinatario: text(form.nome),
    email: text(form.email).toLowerCase(),
    telefone: onlyDigits(form.telefone) || null,
    cpf: cpf || null,
    cep: onlyDigits(form.cep),
    logradouro: text(form.logradouro),
    numero: text(form.numero),
    complemento: text(form.complemento) || null,
    bairro: text(form.bairro),
    cidade: text(form.cidade),
    estado: text(form.estado).toUpperCase().slice(0, 2),
    frete_servico_id: shipping.id,
    frete_servico: text(shipping.name),
    frete_prazo: text(shipping.days) || null,
  };
}
