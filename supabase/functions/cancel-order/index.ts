// Permite ao cliente cancelar o próprio pedido enquanto ainda não foi enviado.
// Devolve o que foi pago. Se o dinheiro não voltar, o pedido sai da fila mesmo assim, o cliente fica
// sabendo e a equipe recebe um e-mail.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "npm:stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { ADMIN_EMAILS, notify } from "../_shared/notify.ts";
import { releasePayment } from "../_shared/orderRefund.ts";
import { brl } from "../_shared/subscriptions.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CANCELLABLE = new Set(["pendente", "pago", "confirmado", "preparando", "torrando", "embalando"]);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { pedido_id, motivo } = await req.json().catch(() => ({}));
    if (!pedido_id || typeof pedido_id !== "string") {
      return new Response(JSON.stringify({ error: "pedido_id obrigatório" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData } = await admin.auth.getUser(token);
    const user = userData.user;
    if (!user) {
      return new Response(JSON.stringify({ error: "Sessão inválida" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: pedido, error: pErr } = await admin
      .from("pedidos")
      .select("id, order_number, user_id, status, stripe_payment_intent, total")
      .eq("id", pedido_id)
      .maybeSingle();
    if (pErr || !pedido) {
      return new Response(JSON.stringify({ error: "Pedido não encontrado" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (pedido.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Sem permissão" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!CANCELLABLE.has(pedido.status)) {
      return new Response(
        JSON.stringify({ error: `Pedido no status "${pedido.status}" não pode ser cancelado. Entre em contato.` }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2025-08-27.basil" });
    const release = await releasePayment({
      cancel: (id) => stripe.paymentIntents.cancel(id),
      statusOf: async (id) => (await stripe.paymentIntents.retrieve(id)).status,
      refund: (id) => stripe.refunds.create({ payment_intent: id, reason: "requested_by_customer", metadata: { pedido_id, motivo: motivo || "" } }),
    }, { status: pedido.status, paymentIntent: pedido.stripe_payment_intent });
    const refunded = release === "devolvido";

    const novoStatus = refunded ? "reembolsado" : "cancelado";
    const { error: uErr } = await admin
      .from("pedidos")
      .update({ status: novoStatus })
      .eq("id", pedido_id);
    if (uErr) throw uErr;

    let avisado = false;
    if (release === "nao_devolvido") {
      const sent = await Promise.all(ADMIN_EMAILS.map((to) => notify({
        type: "admin_refund_failed", to, pedidoId: pedido_id, maxAttempts: 2,
        data: { numero: pedido.order_number, valor: brl(pedido.total) },
      })));
      avisado = sent.some(Boolean);
    }

    return new Response(JSON.stringify({ ok: true, refunded, status: novoStatus, devolucaoPendente: release === "nao_devolvido", avisado }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cancel-order] erro", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
