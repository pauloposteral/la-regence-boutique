// Sends one issue of the news. Only the signed-in admin calls it: a test goes to the admin alone; the real sending goes to who
// confirmed the address and did not leave, a few at a time, and never twice to the same person.
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { isStoreCaller, type AccessClient } from "../_shared/callerAccess.ts";
import { editionLogType, isActive, nextRecipients } from "../_shared/newsletter.ts";
import { findEdition } from "../_shared/newsEditions.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
/** `send-email` accepts 30 messages a minute from one caller. */
const BATCH = 25;
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const authorization = req.headers.get("Authorization");
    if (!(await isStoreCaller(authorization, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", admin as unknown as AccessClient))) return reply({ error: "Acesso negado" }, 403);

    const { edition: slug, mode } = await req.json();
    const edition = findEdition(slug);
    if (!edition || (mode !== "test" && mode !== "list")) return reply({ error: "Edição ou envio inválido" }, 400);
    const send = (to: string, token: string) => admin.functions.invoke("send-email", { body: { type: "newsletter_edition", to, data: { edition: edition.slug, token } } });

    if (mode === "test") {
      const { data } = await admin.auth.getUser(authorization!.replace(/^Bearer\s+/i, ""));
      if (!data.user?.email) return reply({ error: "Entre com a sua conta para receber o teste" }, 400);
      const { error } = await send(data.user.email, "teste");
      if (error) throw error;
      return reply({ success: true, sent: 1, to: data.user.email });
    }

    const tipo = editionLogType(edition.slug);
    const [people, log] = await Promise.all([
      admin.from("newsletter_subscribers").select("email, confirmed, unsubscribed_at, confirmation_token").eq("confirmed", true).is("unsubscribed_at", null).order("created_at"),
      admin.from("notification_log").select("destinatario").eq("tipo", tipo).eq("status", "sent"),
    ]);
    if (people.error || log.error) throw people.error ?? log.error;
    const { batch, remaining } = nextRecipients((people.data ?? []).filter(isActive), (log.data ?? []).map((row) => row.destinatario), BATCH);

    let sent = 0;
    for (const person of batch) {
      const { error } = await send(person.email, person.confirmation_token);
      const { error: logError } = await admin.from("notification_log").insert({ tipo, canal: "email", destinatario: person.email, assunto: edition.subject, status: error ? "failed" : "sent", tentativas: 1, sent_at: error ? null : new Date().toISOString(), ultimo_erro: error?.message ?? null });
      if (error) { console.error("[novidades] envio", { edition: edition.slug, reason: error.message }); continue; }
      sent++;
      // WHY stop: without the record the next batch would write to this person again.
      if (logError) throw logError;
    }
    console.log("[novidades] edição enviada", { edition: edition.slug, sent, failed: batch.length - sent, remaining });
    return reply({ success: true, sent, failed: batch.length - sent, remaining });
  } catch (cause) {
    console.error("[novidades] edição não enviada", cause);
    return reply({ error: "O envio parou. Veja o registro antes de tentar de novo." }, 500);
  }
});
