export interface CheckoutForm {
  nome: string;
  email: string;
  telefone: string;
  cpf: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  /** Melhor Envio service id. */
  frete: string;
  freteNome: string;
  freteCompany: string;
  fretePreco: number;
  fretePrazo: string;
  presente: boolean;
  mensagemPresente: string;
  metodoPagamento: "card" | "pix";
}

export const EMPTY_FORM: CheckoutForm = {
  nome: "", email: "", telefone: "", cpf: "",
  cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "",
  frete: "", freteNome: "", freteCompany: "", fretePreco: 0, fretePrazo: "",
  presente: false, mensagemPresente: "",
  // WHY card: every account at Stripe takes cards; Pix is a choice the customer makes.
  metodoPagamento: "card",
};

export type UpdateForm = (patch: Partial<CheckoutForm>) => void;

export interface StepProps {
  form: CheckoutForm;
  errors: Record<string, string>;
  update: UpdateForm;
}

export interface ShippingOption {
  id: string;
  name: string;
  company: string;
  price: number;
  free?: boolean;
  delivery_time?: number | null;
  delivery_range?: { min: number; max: number } | null;
}

export function deliveryTime(option: Pick<ShippingOption, "delivery_range" | "delivery_time">): string {
  if (option.delivery_range) return `${option.delivery_range.min} a ${option.delivery_range.max} dias úteis`;
  return option.delivery_time ? `até ${option.delivery_time} dias úteis` : "";
}

/** Form fields of a chosen service (the price always comes from the latest quote). */
export function shippingSelection(option?: ShippingOption): Pick<CheckoutForm, "frete" | "freteNome" | "freteCompany" | "fretePreco" | "fretePrazo"> {
  if (!option) return { frete: "", freteNome: "", freteCompany: "", fretePreco: 0, fretePrazo: "" };
  return { frete: String(option.id), freteNome: option.name, freteCompany: option.company, fretePreco: option.price, fretePrazo: deliveryTime(option) };
}
