import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import AddressForm, { emptyEndereco, validarEndereco, type EnderecoAssinatura } from "@/components/subscription/AddressForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { loadSavedCustomer } from "@/lib/checkoutPrefill";
import type { ClubPlan } from "@/lib/clubPlans";
import { serverReason } from "@/lib/functionError";
import type { Grind } from "@/lib/grind";
import { formatBRL } from "@/lib/money";

interface ClubAddressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: { id: string; email?: string };
  plan: ClubPlan;
  grind: Grind;
  /** Null means a surprise every month. */
  coffeeId: string | null;
}

/** Last step before Stripe: the payment page only opens with a complete delivery address. */
const ClubAddressDialog = ({ open, onOpenChange, user, plan, grind, coffeeId }: ClubAddressDialogProps) => {
  const [address, setAddress] = useState<EnderecoAssinatura>(emptyEndereco);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || ready) return;
    let active = true;
    loadSavedCustomer(user)
      .then(({ nome, telefone, cpf, cep, logradouro, numero, complemento, bairro, cidade, estado }) => {
        const saved = Object.fromEntries(Object.entries({ destinatario: nome, telefone, cpf, cep, logradouro, numero, complemento, bairro, cidade, estado }).filter(([, value]) => value));
        if (active) setAddress((current) => ({ ...current, ...saved }));
      })
      .catch((error: unknown) => console.error("[clube] dados salvos", error))
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [open, ready, user]);

  const confirm = async () => {
    const problem = validarEndereco(address) ?? (address.telefone.replace(/\D/g, "").length < 10 ? "Informe o celular com DDD" : address.cpf ? null : "Informe o CPF de quem vai receber");
    if (problem) { toast.error(problem); return; }
    setSubmitting(true);
    try {
      const phone = address.telefone.replace(/\D/g, "");
      const { error: profileError } = await supabase.from("profiles").update({ phone, cpf: address.cpf.replace(/\D/g, "") }).eq("user_id", user.id);
      if (profileError) console.error("[clube] perfil", profileError);

      const { data: saved, error: addressError } = await supabase.from("enderecos").insert({
        user_id: user.id,
        apelido: "Assinatura",
        cep: address.cep.replace(/\D/g, ""),
        logradouro: address.logradouro.trim(),
        numero: address.numero.trim(),
        complemento: [address.complemento.trim(), address.referencia.trim() && `Ref: ${address.referencia.trim()}`].filter(Boolean).join(", ") || null,
        bairro: address.bairro.trim(),
        cidade: address.cidade.trim(),
        estado: address.estado.trim().toUpperCase(),
      }).select("id").single();
      if (addressError) throw addressError;

      const { data, error } = await supabase.functions.invoke("create-subscription-checkout", {
        body: { tipo: plan.tipo, moagem: grind, cafeSurpresa: coffeeId === null, produtoId: coffeeId, enderecoId: saved.id, telefone: address.telefone, destinatario: address.destinatario.trim() },
      });
      if (error) throw error;
      if (!data?.url) throw new Error(data?.error || "sem endereço de pagamento");
      window.location.href = data.url;
    } catch (cause: unknown) {
      console.error("[clube] pagamento", cause);
      toast.error(await serverReason(cause, "O pagamento não abriu. Tente de novo ou fale com a gente no WhatsApp."));
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!submitting) onOpenChange(next); }}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-8">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl font-semibold text-brown-dark">Para onde vai o seu café?</DialogTitle>
          <DialogDescription className="font-body text-base text-brown">Plano {plan.label}, {formatBRL(plan.price)} por mês com frete incluído. O pagamento abre em seguida.</DialogDescription>
        </DialogHeader>
        {ready ? (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void confirm(); }} className="space-y-6">
            <AddressForm value={address} onChange={setAddress} disabled={submitting} askCpf />
            <Button type="submit" size="lg" disabled={submitting} className="min-h-[3.25rem] w-full bg-gold text-base font-semibold text-brown-deep hover:bg-gold-light">
              {submitting ? <><Loader2 className="animate-spin" /> Abrindo o pagamento…</> : "Ir para o pagamento"}
            </Button>
          </form>
        ) : (
          <p role="status" className="flex items-center justify-center gap-3 py-16 font-body text-base text-brown"><Loader2 className="h-5 w-5 animate-spin text-gold-ink" aria-hidden="true" /> Buscando seus dados…</p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ClubAddressDialog;
