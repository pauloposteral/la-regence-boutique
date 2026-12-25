import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { serverReason } from "@/lib/functionError";
import { renderEmail } from "../../../supabase/functions/_shared/emailTemplates";
import { editionLogType, isActive } from "../../../supabase/functions/_shared/newsletter";
import { NEWS_EDITIONS } from "../../../supabase/functions/_shared/newsEditions";

interface SendResult { sent: number; failed?: number; remaining?: number; to?: string; error?: string }

async function loadAudience(edition: string) {
  const [people, log] = await Promise.all([
    supabase.from("newsletter_subscribers").select("confirmed, unsubscribed_at"),
    supabase.from("notification_log").select("id", { count: "exact", head: true }).eq("tipo", editionLogType(edition)).eq("status", "sent"),
  ]);
  if (people.error || log.error) throw people.error ?? log.error;
  return { active: people.data.filter(isActive).length, waiting: people.data.filter((person) => !person.confirmed).length, received: log.count ?? 0 };
}

/** The news of the month: how it looks, a test to the admin and the sending to who asked to receive it. */
const AdminNovidades = () => {
  const queryClient = useQueryClient();
  const [slug, setSlug] = useState(NEWS_EDITIONS[NEWS_EDITIONS.length - 1].slug);
  const [sending, setSending] = useState(false);
  const email = useMemo(() => renderEmail("newsletter_edition", { edition: slug, token: "teste" }), [slug]);
  const { data: audience } = useQuery({ queryKey: ["admin-novidades", slug], queryFn: () => loadAudience(slug) });
  const left = audience ? Math.max(0, audience.active - audience.received) : 0;

  const send = async (mode: "test" | "list") => {
    setSending(true);
    const { data, error } = await supabase.functions.invoke<SendResult>("newsletter-send", { body: { edition: slug, mode } });
    setSending(false);
    if (error || !data || data.error) {
      console.error("[novidades] envio", error ?? data?.error);
      toast.error(data?.error ?? (await serverReason(error, "O e-mail não saiu. Tente de novo em alguns minutos.")));
      return;
    }
    toast.success(mode === "test" ? `Teste enviado para ${data.to}` : `${data.sent} enviados${data.failed ? `, ${data.failed} com falha` : ""}${data.remaining ? `. Faltam ${data.remaining}: espere um minuto e envie de novo` : ""}.`);
    void queryClient.invalidateQueries({ queryKey: ["admin-novidades"] });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-5 font-body text-base">
        <h1 className="font-display text-3xl text-brown-dark">Novidades</h1>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Edição</span>
          <select value={slug} onChange={(event) => setSlug(event.target.value)} className="h-12 w-full rounded-lg border border-input bg-card px-3">
            {NEWS_EDITIONS.map((edition) => <option key={edition.slug} value={edition.slug}>{edition.slug}, {edition.heading}</option>)}
          </select>
        </label>
        <p><strong className="block text-sm">Assunto</strong>{email?.subject}</p>
        <p className="text-brown">{audience ? `${audience.active} ${audience.active === 1 ? "pessoa recebe" : "pessoas recebem"} as novidades. ${audience.waiting} ainda não confirmaram o e-mail. Esta edição já foi para ${audience.received}.` : "Contando os inscritos…"}</p>
        <div className="flex flex-col gap-2.5">
          <Button variant="outline" disabled={sending} onClick={() => void send("test")}>Mandar um teste para mim</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button disabled={sending || left === 0}>{left === 0 ? "Ninguém para receber agora" : `Enviar para ${left}`}</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Enviar esta edição para {left} {left === 1 ? "pessoa" : "pessoas"}?</AlertDialogTitle>
                <AlertDialogDescription>O e-mail sai na hora e não dá para chamar de volta. Mande um teste para você antes.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction onClick={() => void send("list")}>Enviar agora</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
      {email && <iframe title="Como o e-mail chega" sandbox="" srcDoc={email.html} className="h-[46rem] w-full rounded-xl border border-border bg-white" />}
    </div>
  );
};

export default AdminNovidades;
