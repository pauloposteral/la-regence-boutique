import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, callerKey } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization header");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify user with anon client
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    // Rate limit: 3 account-deletion attempts / hour / user
    const allowed = await checkRateLimit(callerKey(req, "delete-account", user.id), 3, 3600);
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: "Muitas tentativas. Aguarde antes de tentar novamente." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role to delete user data and account
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const userId = user.id;

    // An active plan keeps charging at Stripe after the account is gone, and an order on its way still
    // needs its address: both have to end before the data can be erased.
    const { count: activePlans, error: planError } = await adminClient.from("assinaturas")
      .select("id", { count: "exact", head: true }).eq("user_id", userId).neq("status", "cancelada");
    if (planError) throw planError;
    if (activePlans) throw new Error("Você tem uma assinatura ativa. Cancele em Assinaturas antes de excluir a conta.");
    const { count: openOrders, error: orderError } = await adminClient.from("pedidos")
      .select("id", { count: "exact", head: true }).eq("user_id", userId)
      .in("status", ["pago", "confirmado", "preparando", "torrando", "embalando", "enviado", "saiu_para_entrega"]);
    if (orderError) throw orderError;
    if (openOrders) throw new Error("Você tem um pedido em andamento. Espere a entrega para excluir a conta.");

    // Past orders stay for accounting, without who received them.
    const { error: scrubError } = await adminClient.from("pedidos")
      .update({ endereco_entrega: null, email_visitante: null, mensagem_presente: null }).eq("user_id", userId);
    if (scrubError) throw scrubError;

    // Delete user data from all tables (order matters for FK constraints)
    await adminClient.from("favoritos").delete().eq("user_id", userId);
    await adminClient.from("avaliacoes").delete().eq("user_id", userId);
    await adminClient.from("enderecos").delete().eq("user_id", userId);
    await adminClient.from("assinaturas").delete().eq("user_id", userId);
    await adminClient.from("profiles").delete().eq("user_id", userId);
    await adminClient.from("user_roles").delete().eq("user_id", userId);

    // Delete auth user
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteError) throw deleteError;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[delete-account]", error);
    const message = (error as { message?: unknown } | null)?.message;
    return new Response(JSON.stringify({ error: typeof message === "string" ? message : "Erro ao excluir a conta" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
