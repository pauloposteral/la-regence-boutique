import { Link } from "react-router-dom";
import { maskCpf, maskPhone } from "@/lib/masks";
import Field from "./Field";
import type { StepProps } from "./types";

const CustomerStep = ({ form, errors, update, signedIn }: StepProps & { signedIn: boolean }) => (
  <div className="space-y-5">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="font-display text-[1.75rem] leading-tight text-brown-dark lg:text-4xl">Seus dados</h2>
      {!signedIn && (
        <p className="font-body text-base text-brown">
          Já tem conta? <Link to="/auth?next=%2Fcheckout" className="font-semibold text-gold-ink underline underline-offset-4">Entrar</Link>
        </p>
      )}
    </div>
    <Field id="checkout-nome" label="Nome completo" autoComplete="name" value={form.nome} error={errors.nome} onChange={(nome) => update({ nome })} />
    <Field id="checkout-email" label="E-mail" type="email" inputMode="email" autoComplete="email" value={form.email} error={errors.email}
      hint="O código de rastreio chega aqui." onChange={(email) => update({ email })} />
    <div className="grid gap-5 sm:grid-cols-2">
      <Field id="checkout-telefone" label="Celular com DDD" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(00) 00000-0000"
        value={form.telefone} error={errors.telefone} onChange={(value) => update({ telefone: maskPhone(value) })} />
      <Field id="checkout-cpf" label="CPF" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" value={form.cpf} error={errors.cpf}
        hint="A transportadora pede no envio." onChange={(value) => update({ cpf: maskCpf(value) })} />
    </div>
  </div>
);

export default CustomerStep;
