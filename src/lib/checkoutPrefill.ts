import type { CheckoutForm } from "@/components/checkout/types";
import { supabase } from "@/integrations/supabase/client";
import { maskCep, maskCpf, maskPhone } from "./masks";

/** What the customer already told us: profile and main address. Empty fields are left out. */
export async function loadSavedCustomer(user: { id: string; email?: string }): Promise<Partial<CheckoutForm>> {
  const [profile, address] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, cpf").eq("user_id", user.id).maybeSingle(),
    supabase.from("enderecos").select("cep, logradouro, numero, complemento, bairro, cidade, estado")
      .eq("user_id", user.id).order("principal", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const saved: Partial<CheckoutForm> = {
    nome: profile.data?.full_name ?? "",
    email: user.email ?? "",
    telefone: maskPhone(profile.data?.phone ?? ""),
    cpf: maskCpf(profile.data?.cpf ?? ""),
    cep: maskCep(address.data?.cep ?? ""),
    logradouro: address.data?.logradouro ?? "",
    numero: address.data?.numero ?? "",
    complemento: address.data?.complemento ?? "",
    bairro: address.data?.bairro ?? "",
    cidade: address.data?.cidade ?? "",
    estado: (address.data?.estado ?? "").toUpperCase(),
  };
  return Object.fromEntries(Object.entries(saved).filter(([, value]) => value)) as Partial<CheckoutForm>;
}

/** Keeps the address for the next purchase, without piling up copies of the same one. */
export async function saveAddress(userId: string, form: CheckoutForm): Promise<void> {
  const cep = form.cep.replace(/\D/g, "");
  const { data: saved, error: readError } = await supabase.from("enderecos").select("cep, numero").eq("user_id", userId);
  if (readError) { console.error("[checkout] endereços", readError); return; }
  if (saved.some((address) => address.cep.replace(/\D/g, "") === cep && address.numero === form.numero.trim())) return;
  const { error } = await supabase.from("enderecos").insert({
    user_id: userId,
    cep,
    logradouro: form.logradouro.trim(),
    numero: form.numero.trim(),
    complemento: form.complemento.trim() || null,
    bairro: form.bairro.trim(),
    cidade: form.cidade.trim(),
    estado: form.estado.trim().toUpperCase(),
    principal: saved.length === 0,
  });
  if (error) console.error("[checkout] salvar endereço", error);
}
