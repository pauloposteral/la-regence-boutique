import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "npm:stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { stateOf } from "../_shared/insidePayment.ts";
import { markOrderPaid } from "../_shared/orderPaid.ts";
import { callerKey, checkRateLimit } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

/**
 * The page that shows the Pix asks here whether it was paid. It asks Stripe too, so the order moves on even if the webhook is late.
 * It answers one word: the number of the order is a random UUID, and nothing about who bought leaves this function.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: { ...corsHeaders, "X-LR-Order-Mail": "2" } });
  try {
    if (!(await checkRateLimit(callerKey(req, "payment-status"), 40, 60))) return answer({ error: "Muitas consultas. Aguarde um minuto." }, 429);
    const { pedidoId } = await req.json();
    if (typeof pedidoId !== "string" || !/^[0-9a-f-]{36}$/i.test(pedidoId)) return answer({ error: "Pedido inválido" }, 400);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error } = await admin.from("pedidos").select("status, stripe_payment_intent").eq("id", pedidoId).maybeSingle();
    if (error) throw error;
    if (!order) return answer({ error: "Pedido não encontrado" }, 404);
    if (order.status !== "pendente" || !order.stripe_payment_intent) return answer({ state: stateOf(order.status) });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2025-08-27.basil" });
    const intent = await stripe.paymentIntents.retrieve(order.stripe_payment_intent);
    if (intent.status !== "succeeded" || intent.metadata?.pedido_id !== pedidoId) return answer({ state: intent.status === "canceled" || intent.status === "requires_payment_method" ? "over" : "waiting" });
    await markOrderPaid(admin, { orderId: pedidoId, paymentIntent: intent.id, ownerEmail: Deno.env.get("OWNER_EMAIL") || "pauloposteral@hotmail.com" });
    return answer({ state: "paid" });
  } catch (cause: unknown) {
    console.error("[payment-status]", cause);
    return answer({ error: "Não deu para consultar agora." }, 500);
  }
});
