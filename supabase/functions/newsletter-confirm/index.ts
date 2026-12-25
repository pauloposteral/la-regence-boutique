// Newsletter confirmation endpoint — validates token and marks subscriber as confirmed
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { isActive } from "../_shared/newsletter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    let token: string | null = null;
    if (req.method === "GET") {
      const url = new URL(req.url);
      token = url.searchParams.get("token");
    } else {
      const body = await req.json().catch(() => ({}));
      token = body.token || null;
    }

    if (!token || !UUID_RE.test(token)) {
      return new Response(JSON.stringify({ error: "Token inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data, error } = await admin
      .from("newsletter_subscribers")
      .select("id, email, confirmed, unsubscribed_at")
      .eq("confirmation_token", token)
      .maybeSingle();

    if (error) throw error;
    if (data && !isActive(data)) {
      const { error: saveError } = await admin
        .from("newsletter_subscribers")
        .update({ confirmed: true, confirmed_at: new Date().toISOString(), unsubscribed_at: null })
        .eq("id", data.id);
      if (saveError) throw saveError;
      // WHY only here: opening the link again must not send the welcome twice.
      const { error: emailError } = await admin.functions.invoke("send-email", { body: { type: "newsletter_welcome", to: data.email, data: { token } } });
      if (emailError) console.error("[novidades] boas-vindas não enviadas", emailError);
    }
    if (!data) {
      return new Response(JSON.stringify({ error: "Token não encontrado" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ success: true, email: data.email }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("newsletter-confirm error:", err);
    return new Response(JSON.stringify({ error: err.message || "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
