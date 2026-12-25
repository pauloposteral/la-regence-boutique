import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Field from "@/components/checkout/Field";
import Disclosure from "@/components/Disclosure";
import LabelTable from "@/components/LabelTable";
import HelpPage from "@/components/HelpPage";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { STORE } from "@/lib/storeInfo";

/** WHY the padding with a negative margin: 44 px for the finger without a taller row. */
const rowLink = "-my-3 inline-block py-3 font-semibold underline decoration-plum/50 underline-offset-4";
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
    <HelpPage path="/contato" tone="leaf" title="Fale com a gente" intro={<p>De segunda a sábado, das 8h às 18h.</p>} photo="/images/loja/prensa-francesa-800.webp" photoClass="object-[50%_76%]" message="Olá! Vim pela loja da La Regence.">
          <LabelTable
            caption="Onde encontrar a gente"
            rows={[
              ["Telefone", <a key="tel" href={`tel:${STORE.phoneE164}`} className={rowLink}>{STORE.phoneDisplay}</a>],
              ["E-mail", <a key="mail" href={`mailto:${STORE.email}`} className={rowLink}>contato@<wbr />cafelaregence.com.br</a>],
              ["Endereço", `${STORE.addressLine}, ${STORE.city}, ${STORE.state}`],
              ["Instagram", <a key="insta" href={STORE.instagramUrl} target="_blank" rel="noopener noreferrer" className={rowLink}>{STORE.instagramHandle}</a>],
            ]}
          />

        <div className="mt-6 border-t border-cream-500"><Disclosure title="Escrever por aqui">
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
        </Disclosure></div>
    </HelpPage>
  );
};

export default ContatoPage;
