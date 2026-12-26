import { useState, type FormEvent } from "react";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import Field from "@/components/checkout/Field";
import LabelTable from "@/components/LabelTable";
import HelpPage from "@/components/HelpPage";
import HelpTiles from "@/components/HelpTiles";
import PanelPhoto from "@/components/PanelPhoto";
import PersonPhoto from "@/components/PersonPhoto";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { localSrcSet } from "@/lib/productPhotos";
import { MAP_URL, STORE } from "@/lib/storeInfo";

/** WHY the padding with a negative margin: 44 px for the finger without a taller row. */
const rowLink = "-my-3 inline-block py-3 font-semibold underline decoration-plum/50 underline-offset-4";
const MESSAGE = "Olá! Vim pela loja da La Regence.";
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

  const write = sent ? <p role="status" className="font-body text-lg text-brown">Mensagem enviada. A resposta chega no seu e-mail.</p> : (
    <form onSubmit={(event) => void send(event)} className="flex h-full flex-col gap-3 lg:block lg:space-y-5" aria-busy={sending}>
      <input type="text" name="website" value={trap} onChange={(event) => setTrap(event.target.value)} className="absolute h-0 w-0 overflow-hidden opacity-0" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Field id="contato-nome" label="Nome" autoComplete="name" required maxLength={100} value={form.nome} onChange={(nome) => setForm((current) => ({ ...current, nome }))} />
      <Field id="contato-email" label="E-mail" type="email" inputMode="email" autoComplete="email" required maxLength={255} value={form.email} onChange={(email) => setForm((current) => ({ ...current, email }))} />
      <div className="flex min-h-[5.5rem] flex-1 flex-col">
        <Label htmlFor="contato-mensagem" className="font-body text-[15px] font-semibold text-brown-dark">Mensagem</Label>
        <Textarea id="contato-mensagem" required maxLength={2000} rows={2} value={form.mensagem} onChange={(event) => setForm((current) => ({ ...current, mensagem: event.target.value }))} className="mt-1.5 min-h-0 flex-1 resize-none px-4 py-3 font-body text-base md:text-base lg:min-h-[8rem]" />
      </div>
      <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">{sending ? "Enviando…" : "Enviar mensagem"}</Button>
    </form>
  );

  return (
    <HelpPage
      path="/contato" tone="leaf" title="Fale com a gente" intro={<p>De segunda a sábado, das 8h às 18h.</p>} message={MESSAGE}
      photo="/images/loja/prensa-francesa-800.webp" photoClass="object-[50%_76%] lg:hidden" person={<PersonPhoto name="celular" silent eager sizes="36rem" className="h-full w-full object-[50%_30%]" />}
      panels={[
        {
          id: "conversar", label: "Conversar", phoneOnly: true,
          content: (
            <div className="flex h-full flex-col gap-3">
              <PersonPhoto name="celular" silent eager sizes="92vw" className="h-0 min-h-[8rem] w-full flex-1 rounded-2xl object-[50%_24%]" />
              <HelpTiles message={MESSAGE} />
            </div>
          ),
        },
        {
          id: "onde", label: "Onde estamos",
          content: (
            <div className="flex h-full flex-col lg:block">
              <LabelTable
                caption="Onde encontrar a gente"
                rows={[
                  ["Telefone", <a key="tel" href={`tel:${STORE.phoneE164}`} className={rowLink}>{STORE.phoneDisplay}</a>],
                  ["E-mail", <a key="mail" href={`mailto:${STORE.email}`} className={rowLink}>contato@<wbr />cafelaregence.com.br</a>],
                  ["Endereço", `${STORE.addressLine}, ${STORE.city}, ${STORE.state}`],
                  ["Instagram", <a key="insta" href={STORE.instagramUrl} target="_blank" rel="noopener noreferrer" className={rowLink}>{STORE.instagramHandle}</a>],
                ]}
              />
              <PanelPhoto>
                <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="overflow-hidden bg-photo">
                  <img src="/images/loja/torrefacao-800.webp" srcSet={localSrcSet("/images/loja/torrefacao-800.webp")} sizes="92vw" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_18%]" />
                  <span className="absolute bottom-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-background px-4 font-body text-base font-semibold text-plum"><MapPin className="h-5 w-5" aria-hidden="true" /> Ver no mapa</span>
                </a>
              </PanelPhoto>
            </div>
          ),
        },
        { id: "escrever", label: "Escrever", content: <><h2 className="type-sub mb-4 hidden text-plum lg:block">Escrever por aqui</h2>{write}</> },
      ]}
    />
  );
};

export default ContatoPage;
