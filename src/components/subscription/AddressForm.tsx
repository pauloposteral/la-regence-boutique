import Field from "@/components/checkout/Field";
import { CEP_MESSAGES, useCepLookup } from "@/hooks/useCepLookup";
import { maskCep, maskCpf, maskPhone } from "@/lib/masks";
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

const AddressForm = ({ value, onChange, disabled, askCpf = false }: AddressFormProps) => {
  const set = (patch: Partial<EnderecoAssinatura>) => onChange({ ...value, ...patch });
  const cepStatus = useCepLookup(value.cep, Boolean(value.logradouro), (address) => set(address));

  return (
    <div className="space-y-4">
      <Field id="club-destinatario" label="Quem vai receber" autoComplete="name" disabled={disabled} value={value.destinatario} onChange={(destinatario) => set({ destinatario })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="club-telefone" label="Celular com DDD" type="tel" inputMode="tel" autoComplete="tel-national" disabled={disabled} value={value.telefone} onChange={(phone) => set({ telefone: maskPhone(phone) })} />
        {askCpf && (
          <Field id="club-cpf" label="CPF" inputMode="numeric" autoComplete="off" hint="A transportadora pede no envio." disabled={disabled} value={value.cpf} onChange={(cpf) => set({ cpf: maskCpf(cpf) })} />
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr_7rem]">
        <Field id="club-cep" label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" hint={CEP_MESSAGES[cepStatus]} disabled={disabled} value={value.cep} onChange={(cep) => set({ cep: maskCep(cep) })} />
        <Field id="club-logradouro" label="Rua" autoComplete="address-line1" disabled={disabled} value={value.logradouro} onChange={(logradouro) => set({ logradouro })} />
        <Field id="club-numero" label="Número" placeholder="ou s/n" disabled={disabled} value={value.numero} onChange={(numero) => set({ numero })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="club-complemento" label="Complemento (opcional)" autoComplete="address-line2" disabled={disabled} value={value.complemento} onChange={(complemento) => set({ complemento })} />
        <Field id="club-bairro" label="Bairro" disabled={disabled} value={value.bairro} onChange={(bairro) => set({ bairro })} />
      </div>
      <div className="grid grid-cols-[1fr_5.5rem] gap-4">
        <Field id="club-cidade" label="Cidade" autoComplete="address-level2" disabled={disabled} value={value.cidade} onChange={(cidade) => set({ cidade })} />
        <Field id="club-estado" label="UF" autoComplete="address-level1" maxLength={2} disabled={disabled} value={value.estado} onChange={(estado) => set({ estado: estado.toUpperCase() })} />
      </div>
      <Field id="club-referencia" label="Ponto de referência (opcional)" disabled={disabled} value={value.referencia} onChange={(referencia) => set({ referencia })} />
    </div>
  );
};

export default AddressForm;
