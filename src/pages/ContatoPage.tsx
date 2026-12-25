import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Field from "@/components/checkout/Field";
import FactList from "@/components/FactList";
import Layout from "@/components/layout/Layout";
import PageTitle from "@/components/PageTitle";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { STORE, whatsappUrl } from "@/lib/storeInfo";

const linkClass = "font-semibold text-gold-ink underline underline-offset-4";
const EMPTY = { nome: "", email: "", mensagem: "" };

const ContatoPage = () => {
  const [form, setForm] = useState(EMPTY);
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (trap) return;
    setSending(true);
    const { error } = await supabase.from("contact_messages").insert({ nome: form.nome.trim(), email: form.email.trim(), assunto: null, mensagem: form.mensagem.trim() });
    setSending(false);
    if (error) {
      console.error("[contato] mensagem", error);
      toast.error("A mensagem não foi. Tente de novo ou chame no WhatsApp.");
      return;
    }
    setSent(true);
  };

  return (
    <Layout>
      <SEOHead title="Contato" description="Fale com a La Regence por WhatsApp, e-mail ou formulário, de segunda a sábado, das 8h às 18h." />
      <div className="mx-auto max-w-2xl px-5 pb-12 pt-6 lg:pb-24 lg:pt-16">
        <PageTitle title="Fale com a gente">De segunda a sábado, das 8h às 18h.</PageTitle>
        <Button asChild size="lg" className="mt-5 w-full sm:w-auto"><a href={whatsappUrl("Olá! Vim pela loja da La Regence.")} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp</a></Button>
        <div className="mt-6">
          <FactList
            facts={[
              ["Telefone", <a key="tel" href={`tel:${STORE.phoneE164}`} className={linkClass}>{STORE.phoneDisplay}</a>],
              ["E-mail", <a key="mail" href={`mailto:${STORE.email}`} className={`${linkClass} break-all`}>{STORE.email}</a>],
              ["Endereço", `${STORE.addressLine}, ${STORE.city}, ${STORE.state}`],
            ]}
          />
        </div>

        <h2 className="mt-10 font-display text-[2rem] leading-tight text-brown-dark lg:text-5xl">Escreva por aqui</h2>
        {sent ? <p role="status" className="mt-3 font-body text-lg text-brown">Mensagem enviada. A resposta chega no seu e-mail.</p> : (
          <form onSubmit={(event) => void send(event)} className="mt-4 space-y-5" aria-busy={sending}>
            <input type="text" name="website" value={trap} onChange={(event) => setTrap(event.target.value)} className="absolute h-0 w-0 overflow-hidden opacity-0" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <Field id="contato-nome" label="Nome" autoComplete="name" required maxLength={100} value={form.nome} onChange={(nome) => setForm((current) => ({ ...current, nome }))} />
            <Field id="contato-email" label="E-mail" type="email" inputMode="email" autoComplete="email" required maxLength={255} value={form.email} onChange={(email) => setForm((current) => ({ ...current, email }))} />
            <div>
              <Label htmlFor="contato-mensagem" className="font-body text-[15px] font-semibold text-brown-dark">Mensagem</Label>
              <Textarea id="contato-mensagem" required maxLength={2000} rows={4} value={form.mensagem} onChange={(event) => setForm((current) => ({ ...current, mensagem: event.target.value }))} className="mt-1.5 px-4 py-3 font-body text-base md:text-base" />
            </div>
            <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">{sending ? "Enviando…" : "Enviar mensagem"}</Button>
          </form>
        )}
      </div>
    </Layout>
  );
};

export default ContatoPage;
