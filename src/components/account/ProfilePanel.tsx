import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Field from "@/components/checkout/Field";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { serverReason } from "@/lib/functionError";
import { maskCpf, maskPhone } from "@/lib/masks";
import { PanelLoading } from "./PanelMessage";

interface ProfilePanelProps {
  user: { id: string; email?: string };
  onDeleted: () => void;
}

const EMPTY = { full_name: "", phone: "", cpf: "" };

async function loadProfile(userId: string) {
  const { data, error } = await supabase.from("profiles").select("full_name, phone, cpf").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ?? EMPTY;
}

const ProfilePanel = ({ user, onDeleted }: ProfilePanelProps) => {
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ["profile", user.id], queryFn: () => loadProfile(user.id) });

  useEffect(() => {
    if (data) setProfile({ full_name: data.full_name ?? "", phone: maskPhone(data.phone ?? ""), cpf: maskCpf(data.cpf ?? "") });
  }, [data]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update(profile).eq("user_id", user.id);
    setSaving(false);
    if (error) {
      console.error("[conta] perfil", error);
      toast.error("Não deu para salvar agora. Tente de novo.");
      return;
    }
    toast.success("Dados salvos.");
    await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
  };

  const deleteAccount = async () => {
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) throw error;
      toast.success("Conta excluída.");
      onDeleted();
    } catch (cause: unknown) {
      console.error("[conta] exclusão", cause);
      toast.error(await serverReason(cause, "Não deu para excluir a conta agora. Tente de novo."));
    }
  };

  if (isLoading) return <PanelLoading />;

  return (
    <div className="max-w-2xl py-6 lg:py-10">
      <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="space-y-5">
        <Field id="conta-nome" label="Nome completo" autoComplete="name" value={profile.full_name} onChange={(full_name) => setProfile((current) => ({ ...current, full_name }))} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="conta-telefone" label="Celular com DDD" type="tel" inputMode="tel" autoComplete="tel-national" value={profile.phone} onChange={(value) => setProfile((current) => ({ ...current, phone: maskPhone(value) }))} />
          <Field id="conta-cpf" label="CPF" inputMode="numeric" autoComplete="off" hint="A transportadora pede no envio." value={profile.cpf} onChange={(value) => setProfile((current) => ({ ...current, cpf: maskCpf(value) }))} />
        </div>
        <Button type="submit" size="lg" disabled={saving} className="w-full sm:w-auto">{saving ? "Salvando…" : "Salvar"}</Button>
      </form>

      <div className="mt-10 border-t border-cream-500 pt-5">
        <AlertDialog>
          <AlertDialogTrigger asChild><button type="button" className="min-h-11 font-body text-base text-destructive underline underline-offset-4">Excluir minha conta</button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-3xl font-normal">Excluir a conta de vez?</AlertDialogTitle>
              <AlertDialogDescription className="font-body text-base text-brown">Não dá para desfazer. Seus dados pessoais, favoritos, endereços e histórico são apagados. Pedidos antigos ficam sem o seu nome.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Manter a conta</AlertDialogCancel>
              <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => void deleteAccount()}>Excluir tudo</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default ProfilePanel;
