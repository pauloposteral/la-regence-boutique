import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isStoreCaller, type AccessClient } from "../_shared/callerAccess.ts";
import { renderEmail, type Email, type EmailData } from "../_shared/emailTemplates.ts";
import { leaveHeaders } from "../_shared/newsletter.ts";
import { adminClient } from "../_shared/notify.ts";
import { checkRateLimit, callerKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EmailRequest {
  type: string;
  to: string;
  data?: EmailData;
}

// The sender's address needs to be verified in Resend. Override with the FROM_EMAIL secret.
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") || "Café La Regence <contato@cafelaregence.com.br>";

/** Where the answers of the customers go. */
const REPLY_TO = "contato@cafelaregence.com.br";

async function sendViaResend(to: string, email: Email, headers?: Record<string, string>) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!LOVABLE_API_KEY || !RESEND_API_KEY) {
    throw new Error("Missing LOVABLE_API_KEY or RESEND_API_KEY");
  }
  const res = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": RESEND_API_KEY,
    },
    body: JSON.stringify({ from: FROM_EMAIL, to: [to], reply_to: REPLY_TO, ...email, ...(headers ? { headers } : {}) }),
  });
  if (!res.ok) {
    // Provider bodies may contain customer details. Keep only the HTTP status.
    console.error("[send-email] Resend HTTP", res.status);
    throw new Error("Falha no provedor de e-mail");
  }
  return await res.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { ...corsHeaders, "X-LR-Order-Mail": "2" } });
  }
  try {
    // Only the functions of the store and the signed-in admin send e-mails.
    const allowed = await isStoreCaller(req.headers.get("Authorization"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", adminClient() as unknown as AccessClient);
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { type, to, data } = (await req.json()) as EmailRequest;
    if (!type || !to) {
      return new Response(JSON.stringify({ error: "type e to são obrigatórios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Rate-limit persistido (Postgres): 10 e-mails/min por destinatário + 30/min por IP
    const allowedTo = await checkRateLimit(`send-email:to:${to.toLowerCase()}`, 10, 60);
    const allowedIp = await checkRateLimit(callerKey(req, "send-email"), 30, 60);
    if (!allowedTo || !allowedIp) {
      return new Response(JSON.stringify({ error: "Rate limited" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const rendered = renderEmail(type, data);
    if (!rendered) {
      return new Response(JSON.stringify({ error: "Tipo inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const result = await sendViaResend(to, rendered, leaveHeaders(type, data?.token, Deno.env.get("SUPABASE_URL") ?? ""));
    console.log("[send-email] enviado", { type, id: result?.id });
    return new Response(JSON.stringify({ success: true, id: result?.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch {
    console.error("[send-email] falha no envio");
    return new Response(JSON.stringify({ error: "Erro ao enviar" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
