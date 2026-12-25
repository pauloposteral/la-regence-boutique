import { useState, type ClipboardEvent } from "react";
import { MapPin } from "lucide-react";
import Field from "@/components/checkout/Field";
import { CEP_MESSAGES, useCepLookup } from "@/hooks/useCepLookup";
import { houseNumber, parseAddress, splitStreet } from "@/lib/address";
import { maskCep } from "@/lib/masks";
import type { CepAddress } from "@/lib/viaCep";
import StreetFinder from "./StreetFinder";
import type { Address, UpdateAddress } from "./types";

interface SmartAddressProps {
  /** Start of the field ids: "checkout" gives "checkout-cep". */
  prefix: string;
  value: Address;
  errors: Record<string, string>;
  onChange: UpdateAddress;
  /** Only CEP and number; the rest appears written, and opens to be corrected. */
  compact?: boolean;
}

const link = "min-h-11 font-body text-[15px] font-semibold text-gold-ink underline underline-offset-4";
const NOTHING: Address = { cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "" };

/**
 * The address of a delivery with the least typing: the CEP brings the street, a pasted address fills everything,
 * the number that the phone writes inside the street is understood, and who does not know the CEP finds it by the street.
 */
const SmartAddress = ({ prefix, value, errors, onChange, compact = false }: SmartAddressProps) => {
  const [finding, setFinding] = useState(false);
  const [editing, setEditing] = useState(false);

  const fill = (address: CepAddress) => onChange({
    ...address,
    // A CEP of a whole town knows no street: what was typed stays.
    logradouro: address.logradouro || splitStreet(value.logradouro).street,
    bairro: address.bairro || value.bairro,
    numero: value.numero || houseNumber(value.logradouro, address.logradouro),
  });
  const status = useCepLookup(value.cep, Boolean(value.logradouro), fill);

  const typeCep = (typed: string) => {
    const cep = maskCep(typed);
    // Another CEP is another house. Only here, where the old street would stay out of sight.
    if (compact && value.logradouro && cep !== value.cep) { setEditing(false); onChange({ ...NOTHING, cep }); return; }
    onChange({ cep });
  };
  const pasteAddress = (event: ClipboardEvent<HTMLInputElement>) => {
    const address = parseAddress(event.clipboardData.getData("text"));
    if (!address?.number) return;
    event.preventDefault();
    onChange({ ...NOTHING, cep: address.cep, numero: address.number, complemento: address.complement });
  };
  /** Address books keep the number in the street line. */
  const splitTheStreet = () => {
    const parts = splitStreet(value.logradouro);
    if (parts.number && (!value.numero || value.numero === parts.number)) onChange({ logradouro: parts.street, numero: parts.number, complemento: value.complemento || parts.complement });
  };
  const typeNumber = (typed: string) => {
    const line = splitStreet(typed);
    if (line.number) onChange({ numero: line.number, complemento: value.complemento || line.complement });
    else onChange({ numero: houseNumber(typed, value.logradouro) || typed });
  };

  const hidden = errors.logradouro ?? errors.bairro ?? errors.cidade ?? errors.estado;
  const unknown = status === "missing" || status === "offline";
  const incomplete = status === "found" && (!value.logradouro || !value.bairro);
  const open = !compact || editing || unknown || incomplete || Boolean(hidden);
  const written = compact && !open && status === "found";

  if (finding) return <StreetFinder prefix={prefix} value={value} onChange={onChange} onClose={() => setFinding(false)} />;

  return (
    <div className="space-y-4">
      <div className={compact ? "grid grid-cols-[1fr_7.5rem] gap-3" : "flex flex-wrap items-end gap-x-5"}>
        <Field id={`${prefix}-cep`} label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" wrapperClassName={compact ? undefined : "w-full sm:w-52"}
          value={value.cep} error={errors.cep} hint={CEP_MESSAGES[status]} onChange={typeCep} onPaste={pasteAddress} />
        {compact && (
          <Field id={`${prefix}-numero`} label="Número" placeholder="ou s/n" autoComplete="address-line1" value={value.numero} error={errors.numero} onChange={typeNumber} />
        )}
        {!compact && <button type="button" onClick={() => setFinding(true)} className={link}>Não sei meu CEP</button>}
      </div>

      {written ? (
        <div className="flex items-start gap-3 rounded-2xl bg-cream-200 py-2 pl-4 pr-2 font-body" aria-live="polite">
          <MapPin className="mt-2 h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
          <p className="min-w-0 flex-1 self-center text-base leading-snug text-brown-dark">
            {value.logradouro}{value.numero && `, ${value.numero}`}
            <span className="block text-[15px] text-brown">{value.bairro}, {value.cidade}/{value.estado}</span>
          </p>
          <button type="button" onClick={() => setEditing(true)} className={`${link} shrink-0 px-2`}>Corrigir</button>
        </div>
      ) : compact && !open ? (
        <button type="button" onClick={() => setFinding(true)} className={`${link} -mt-2`}>Não sei meu CEP</button>
      ) : null}

      {open && (
        <>
          <div className={compact ? "" : "grid gap-5 sm:grid-cols-[1fr_8rem]"}>
            <Field id={`${prefix}-logradouro`} label="Rua" autoComplete="address-line1" value={value.logradouro} error={errors.logradouro} onBlur={splitTheStreet} onChange={(logradouro) => onChange({ logradouro })} />
            {!compact && <Field id={`${prefix}-numero`} label="Número" placeholder="ou s/n" value={value.numero} error={errors.numero} onChange={(numero) => onChange({ numero })} />}
          </div>
          <div className={compact ? "grid gap-4" : "grid gap-5 sm:grid-cols-2"}>
            {!compact && <Field id={`${prefix}-complemento`} label="Complemento (opcional)" autoComplete="address-line2" value={value.complemento} onChange={(complemento) => onChange({ complemento })} />}
            <Field id={`${prefix}-bairro`} label="Bairro" autoComplete="address-level3" value={value.bairro} error={errors.bairro} onChange={(bairro) => onChange({ bairro })} />
          </div>
          <div className={compact ? "grid grid-cols-[1fr_5rem] gap-3" : "grid grid-cols-[1fr_5.5rem] gap-5"}>
            <Field id={`${prefix}-cidade`} label="Cidade" autoComplete="address-level2" value={value.cidade} error={errors.cidade} onChange={(cidade) => onChange({ cidade })} />
            <Field id={`${prefix}-estado`} label="UF" autoComplete="address-level1" maxLength={2} value={value.estado} error={errors.estado} onChange={(estado) => onChange({ estado: estado.toUpperCase() })} />
          </div>
        </>
      )}
      {compact && (written || open) && (
        <Field id={`${prefix}-complemento`} label="Complemento (opcional)" placeholder="apto, bloco, casa" autoComplete="address-line2" value={value.complemento} onChange={(complemento) => onChange({ complemento })} />
      )}
    </div>
  );
};

export default SmartAddress;
