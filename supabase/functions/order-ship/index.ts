// Marca um pedido como enviado exigindo transportadora + código de rastreio,
// grava o rastreio e avisa o cliente por e-mail no mesmo clique. Só admin.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { dispatchOrder } from "../_shared/dispatch.ts";
import { adminClient } from "../_shared/notify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autenticado" }, 401);

    const supabase = adminClient();
    const { data: userData } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    const user = userData?.user;
    if (!user) return json({ error: "Sessão inválida" }, 401);

    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Acesso negado" }, 403);

    const { pedidoId, transportadora, codigoRastreio, urlRastreio } =
      await req.json().catch(() => ({}));

    if (!pedidoId) return json({ error: "Pedido não informado" }, 400);
    if (!transportadora?.trim() || !codigoRastreio?.trim())
      return json({ error: "Transportadora e código de rastreio são obrigatórios" }, 400);

    const result = await dispatchOrder(supabase, pedidoId, {
      transportadora: transportadora.trim(), codigo: codigoRastreio.trim(), url: urlRastreio?.trim() || null,
    });
    if (!result.ok) return json({ error: result.error }, result.status);
    return json({ ok: true, emailed: result.emailed, email: result.hasEmail });
  } catch (e) {
    console.error("order-ship error", e);
    return json({ error: e instanceof Error ? e.message : "Erro" }, 500);
  }
});
