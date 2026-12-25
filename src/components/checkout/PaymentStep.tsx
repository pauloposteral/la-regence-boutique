import type { ReactNode } from "react";
import { choiceRow } from "@/lib/choice";
import { formatBRL } from "@/lib/money";
import type { CheckoutForm, UpdateForm } from "./types";

interface PaymentStepProps {
  form: CheckoutForm;
  update: UpdateForm;
  pixDiscount: number;
  onEdit: (step: number) => void;
}

const METHODS: { value: CheckoutForm["metodoPagamento"]; label: string; text: string }[] = [
  { value: "card", label: "Cartão de crédito", text: "Você digita o cartão na página segura do Stripe" },
  { value: "pix", label: "Pix", text: "10% de desconto nos produtos" },
];

const Review = ({ title, step, onEdit, children }: { title: string; step: number; onEdit: (step: number) => void; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-4">
    <div className="min-w-0 font-body text-[15px] leading-relaxed text-brown">
      <h3 className="font-body text-sm font-semibold text-brown-dark lg:text-sm">{title}</h3>
      {children}
    </div>
    <button type="button" onClick={() => onEdit(step)} aria-label={`Editar ${title.toLowerCase()}`} className="min-h-11 shrink-0 px-2 font-body text-sm font-semibold text-gold-ink underline underline-offset-4">Editar</button>
  </div>
);

const PaymentStep = ({ form, update, pixDiscount, onEdit }: PaymentStepProps) => (
  <div className="space-y-6">
    <h2 className="font-display text-[1.75rem] leading-tight text-brown-dark lg:text-4xl">Como você quer pagar?</h2>
    <div className="space-y-2.5" role="radiogroup" aria-label="Forma de pagamento">
      {METHODS.map((method) => {
        const selected = form.metodoPagamento === method.value;
        return (
          <label key={method.value} className={choiceRow(selected, "flex min-h-16 items-center gap-4 px-4 py-3")}>
            <input type="radio" name="payment" aria-label={method.label} checked={selected} onChange={() => update({ metodoPagamento: method.value })} className="h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
            <span className="flex-1 leading-snug">
              <span className="block text-base font-semibold text-brown-dark">{method.label}</span>
              <span className="text-sm text-muted-foreground">{method.text}</span>
            </span>
            {method.value === "pix" && selected && pixDiscount > 0 && <span className="text-sm font-semibold tabular-nums text-gold-ink">menos {formatBRL(pixDiscount)}</span>}
          </label>
        );
      })}
    </div>

    <div className="divide-y divide-cream-500 border-y border-cream-500">
      <Review title="Seus dados" step={0} onEdit={onEdit}>
        <p className="break-words">{form.nome}, {form.email}</p>
        <p>{form.telefone}</p>
      </Review>
      <Review title="Entrega" step={1} onEdit={onEdit}>
        <p>{form.logradouro}, {form.numero}{form.complemento ? `, ${form.complemento}` : ""}. {form.bairro}, {form.cidade}/{form.estado}, CEP {form.cep}</p>
        <p>{form.freteCompany} {form.freteNome}{form.fretePrazo ? `, ${form.fretePrazo}` : ""}</p>
        {form.presente && <p>Presente{form.mensagemPresente ? `: “${form.mensagemPresente}”` : ", sem mensagem"}</p>}
      </Review>
    </div>
  </div>
);

export default PaymentStep;
