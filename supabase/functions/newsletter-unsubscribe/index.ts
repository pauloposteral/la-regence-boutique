// Leaves the list of the news. Two ways in: the page of the store ({ token } in the body) and the "unsubscribe" button that
// Gmail and Apple Mail show by themselves (one-click POST with the token in the address, RFC 8058).
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { TOKEN } from "../_shared/newsletter.ts";
import { checkRateLimit, callerKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const PAGE = "https://cafelaregence.com.br/newsletter/sair";
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const inAddress = new URL(req.url).searchParams.get("token");
  // WHY no change on GET: readers and antivirus open the links of a message by themselves.
  if (req.method === "GET") return Response.redirect(`${PAGE}?token=${encodeURIComponent(inAddress ?? "")}`, 302);
  if (req.method !== "POST") return reply({ error: "Método não aceito" }, 405);

  try {
    if (!(await checkRateLimit(callerKey(req, "newsletter-leave"), 10, 60))) return reply({ error: "Muitas tentativas. Aguarde 1 minuto." }, 429);
    const token = inAddress ?? String((await req.json().catch(() => ({})))?.token ?? "");
    if (!TOKEN.test(token)) return reply({ error: "Este link está incompleto." }, 400);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data, error } = await admin.from("newsletter_subscribers").update({ unsubscribed_at: new Date().toISOString() }).eq("confirmation_token", token).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return reply({ error: "Não achamos esta inscrição." }, 404);
    console.log("[novidades] saída", { id: data.id });
    return reply({ success: true });
  } catch (cause) {
    console.error("[novidades] saída não gravada", cause);
    return reply({ error: "Não deu para sair agora. Tente de novo em alguns minutos." }, 500);
  }
});
