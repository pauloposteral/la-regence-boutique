import SmartAddress from "@/components/address/SmartAddress";
import Field from "@/components/checkout/Field";
import { maskCpf, maskPhone } from "@/lib/masks";
import { isValidCpf } from "../../../supabase/functions/_shared/orderRecipient";

export interface EnderecoAssinatura {
  destinatario: string;
  telefone: string;
  cpf: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  referencia: string;
}

export const emptyEndereco: EnderecoAssinatura = {
  destinatario: "", telefone: "", cpf: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", referencia: "",
};

export function validarEndereco(e: EnderecoAssinatura): string | null {
  if (!e.destinatario.trim()) return "Informe quem vai receber o café";
  if (e.cpf && !isValidCpf(e.cpf)) return "CPF inválido, confira os números";
  if (e.cep.replace(/\D/g, "").length !== 8) return "CEP incompleto";
  if (!e.logradouro.trim()) return "Informe a rua";
  if (!e.numero.trim()) return "Informe o número (use s/n se não houver)";
  if (!e.bairro.trim()) return "Informe o bairro";
  if (!e.cidade.trim()) return "Informe a cidade";
  if (e.estado.trim().length !== 2) return "Informe a UF (2 letras)";
  return null;
}

interface AddressFormProps {
  value: EnderecoAssinatura;
  onChange: (value: EnderecoAssinatura) => void;
  disabled?: boolean;
  /** The page opened from the e-mail link has no account signed in, so it does not ask for the CPF. */
  askCpf?: boolean;
}

/** The club page says what is missing in one sentence, above the button. */
const NO_ERRORS: Record<string, string> = {};

const AddressForm = ({ value, onChange, disabled, askCpf = false }: AddressFormProps) => {
  const set = (patch: Partial<EnderecoAssinatura>) => onChange({ ...value, ...patch });

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-5">
      <Field id="club-destinatario" label="Quem vai receber" autoComplete="name" value={value.destinatario} onChange={(destinatario) => set({ destinatario })} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="club-telefone" label="Celular com DDD" type="tel" inputMode="tel" autoComplete="tel-national" value={value.telefone} onChange={(phone) => set({ telefone: maskPhone(phone) })} />
        {askCpf && (
          <Field id="club-cpf" label="CPF" inputMode="numeric" autoComplete="off" hint="A transportadora pede no envio." value={value.cpf} onChange={(cpf) => set({ cpf: maskCpf(cpf) })} />
        )}
      </div>
      <SmartAddress prefix="club" value={value} errors={NO_ERRORS} onChange={set} />
      <Field id="club-referencia" label="Ponto de referência (opcional)" value={value.referencia} onChange={(referencia) => set({ referencia })} />
    </fieldset>
  );
};

export default AddressForm;
