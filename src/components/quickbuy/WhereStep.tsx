import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SmartAddress from "@/components/address/SmartAddress";
import Field from "@/components/checkout/Field";
import type { StepProps } from "@/components/checkout/types";
import { Button } from "@/components/ui/button";
import { maskCpf, maskPhone } from "@/lib/masks";
import { addressSchema, customerSchema } from "@/lib/validation";
import StepFrame from "./StepFrame";

interface WhereStepProps extends StepProps {
  /** The customer came back to change something: the fields open at once. */
  editing: boolean;
  signedIn: boolean;
  remember: boolean;
  onRemember: (remember: boolean) => void;
  onForget: () => void;
  onNext: () => void;
}

const link = "min-h-11 font-body text-[15px] font-semibold text-gold-ink underline underline-offset-4";
const contactSchema = customerSchema.omit({ cpf: true });

/** Second step: who receives and where. A customer the store already knows only confirms. */
const WhereStep = ({ editing, form, errors, update, signedIn, remember, onRemember, onForget, onNext }: WhereStepProps) => {
  const { pathname, search } = useLocation();
  // Decided once: the summary must not appear in the middle of the typing.
  const [known, setKnown] = useState(() => !editing && contactSchema.safeParse(form).success && addressSchema.safeParse(form).success);

  const cpf = (
    <Field id="rapida-cpf" label="CPF" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" value={form.cpf} error={errors.cpf}
      hint="A transportadora pede no envio." onChange={(value) => update({ cpf: maskCpf(value) })} />
  );

  return (
    <StepFrame onSubmit={onNext} footer={<Button type="submit" size="lg" className="w-full">Continuar <ArrowRight /></Button>}>
      {known ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-cream-200 p-4 font-body">
            <p className="text-base font-semibold text-brown-dark">{form.nome}</p>
            <p className="mt-0.5 text-[15px] leading-snug text-brown">{form.logradouro}, {form.numero}{form.complemento ? `, ${form.complemento}` : ""}. {form.bairro}, {form.cidade}/{form.estado}</p>
            <p className="mt-0.5 break-words text-[15px] leading-snug text-brown">{form.telefone}, {form.email}</p>
            <p className="-mb-2 flex gap-6">
              <button type="button" onClick={() => setKnown(false)} className={link}>Mudar</button>
              {!signedIn && <button type="button" onClick={() => { onForget(); setKnown(false); }} className={link}>Não sou eu</button>}
            </p>
          </div>
          {cpf}
        </div>
      ) : (
        <div className="space-y-4">
          <SmartAddress prefix="rapida" value={form} errors={errors} onChange={update} compact />
          <Field id="rapida-nome" label="Nome completo" autoComplete="name" value={form.nome} error={errors.nome} onChange={(nome) => update({ nome })} />
          <div className="grid gap-4 min-[360px]:grid-cols-2 min-[360px]:gap-3">
            <Field id="rapida-telefone" label="Celular" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(00) 00000-0000" className="px-3" value={form.telefone} error={errors.telefone}
              onChange={(value) => update({ telefone: maskPhone(value) })} />
            <Field id="rapida-cpf" label="CPF" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" className="px-3" value={form.cpf} error={errors.cpf} onChange={(value) => update({ cpf: maskCpf(value) })} />
          </div>
          <Field id="rapida-email" label="E-mail" type="email" inputMode="email" autoComplete="email" value={form.email} error={errors.email}
            hint="O código de rastreio chega aqui. O CPF vai só na etiqueta do envio." onChange={(email) => update({ email })} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-[15px] text-brown-dark">
          <input type="checkbox" checked={remember} onChange={(event) => onRemember(event.target.checked)} className="h-5 w-5 accent-[hsl(var(--primary))]" />
          Lembrar de mim neste aparelho
        </label>
        {!signedIn && <Link to={`/auth?next=${encodeURIComponent(pathname + search)}`} className={`${link} inline-flex items-center`}>Já tenho conta</Link>}
      </div>
    </StepFrame>
  );
};

export default WhereStep;
