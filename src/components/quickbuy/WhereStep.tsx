import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SmartAddress from "@/components/address/SmartAddress";
import Field from "@/components/checkout/Field";
import type { StepProps } from "@/components/checkout/types";
import { Button } from "@/components/ui/button";
import { maskCpf, maskPhone } from "@/lib/masks";
import StepFrame from "./StepFrame";

interface WhereStepProps extends StepProps {
  /** The store already knows who buys and where it goes: only the CPF is asked. */
  known: boolean;
  onChangeKnown: () => void;
  signedIn: boolean;
  remember: boolean;
  onRemember: (remember: boolean) => void;
  onForget: () => void;
  onNext: () => void;
}

const link = "min-h-11 font-body text-[15px] font-semibold text-gold-ink underline underline-offset-4";

const Next = () => <Button type="submit" size="lg" className="w-full">Continuar <ArrowRight /></Button>;
const Cpf = ({ form, errors, update }: StepProps) => (
  <Field id="rapida-cpf" label="CPF" inputMode="numeric" autoComplete="off" spellCheck={false} placeholder="000.000.000-00" value={form.cpf} error={errors.cpf}
    hint="Vai só na etiqueta: a transportadora pede." onChange={(value) => update({ cpf: maskCpf(value) })} />
);

/** Where it goes. A customer the store already knows only confirms. */
const WhereStep = ({ known, onChangeKnown, form, errors, update, signedIn, remember, onRemember, onForget, onNext }: WhereStepProps) => {
  const { pathname, search } = useLocation();
  return (
    <StepFrame onSubmit={onNext} footer={<Next />}>
      {known ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-leaf-soft p-4 font-body">
            <p className="type-name text-plum">{form.nome}</p>
            <p className="mt-1 text-base leading-snug text-brown">{form.logradouro}, {form.numero}{form.complemento ? `, ${form.complemento}` : ""}. {form.bairro}, {form.cidade}/{form.estado}</p>
            <p className="mt-0.5 break-words text-base leading-snug text-brown">{form.telefone}, {form.email}</p>
            <p className="-mb-2 flex gap-6">
              <button type="button" onClick={onChangeKnown} className={link}>Mudar</button>
              {!signedIn && <button type="button" onClick={() => { onForget(); onChangeKnown(); }} className={link}>Não sou eu</button>}
            </p>
          </div>
          <Cpf form={form} errors={errors} update={update} />
        </div>
      ) : <SmartAddress prefix="rapida" value={form} errors={errors} onChange={update} compact />}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-[15px] text-brown-dark">
          <input type="checkbox" checked={remember} onChange={(event) => onRemember(event.target.checked)} className="h-5 w-5 accent-[hsl(var(--primary))]" />
          Lembrar de mim neste aparelho
        </label>
        {!signedIn && <Link to={`/auth?next=${encodeURIComponent(pathname + search)}`} className={`${link} inline-flex items-center`}>Já tenho conta</Link>}
      </div>
    </StepFrame>
  );
};

/** Who receives it. */
export const WhoStep = ({ form, errors, update, onNext }: StepProps & { onNext: () => void }) => (
  <StepFrame onSubmit={onNext} footer={<Next />}>
    <div className="space-y-3 lg:space-y-4">
      <Field id="rapida-nome" label="Nome completo" autoComplete="name" value={form.nome} error={errors.nome} onChange={(nome) => update({ nome })} />
      <Field id="rapida-email" label="E-mail" type="email" inputMode="email" autoComplete="email" spellCheck={false} value={form.email} error={errors.email}
        hint="O código de rastreio chega aqui." onChange={(email) => update({ email })} />
      <Field id="rapida-telefone" label="Celular" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(00) 00000-0000" value={form.telefone} error={errors.telefone}
        onChange={(value) => update({ telefone: maskPhone(value) })} />
      <Cpf form={form} errors={errors} update={update} />
    </div>
  </StepFrame>
);

export default WhereStep;
