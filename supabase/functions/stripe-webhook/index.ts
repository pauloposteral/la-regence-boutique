import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "npm:stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { clubPlanOf } from "../_shared/clubPrices.ts";
import { invoiceSubscriptionId, periodEndOf } from "../_shared/clubBilling.ts";
import { ensureCicloAndNotify } from "../_shared/subscriptions.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
    apiVersion: "2025-08-27.basil",
  });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  /**
   * Cria ou atualiza a assinatura local a partir do objeto do Stripe.
   * Também resolve o endereço de entrega escolhido no checkout (metadata).
   * Retorna o id local da assinatura.
   */
  async function upsertAssinatura(sub: Stripe.Subscription): Promise<string | null> {
    if (!clubPlanOf(sub)) return null; // Assinatura de outro produto da mesma conta do Stripe.
    const meta = sub.metadata || {};
    const userId = meta.user_id;
    if (!userId) {
      console.warn(`⚠️ Subscription ${sub.id} sem user_id no metadata`);
      return null;
    }

    const priceId = sub.items.data[0]?.price.id;
    const unitAmount = sub.items.data[0]?.price.unit_amount || 0;
    const statusMap: Record<string, "ativa" | "pausada" | "cancelada"> = {
      active: "ativa", trialing: "ativa", past_due: "ativa",
      paused: "pausada",
      canceled: "cancelada", incomplete_expired: "cancelada", unpaid: "cancelada",
    };
    const localStatus = statusMap[sub.status] || "cancelada";
    const periodEndUnix = periodEndOf(sub as any);
    const proxima = periodEndUnix ? new Date(periodEndUnix * 1000).toISOString() : null;
    const cancelaEm = sub.cancel_at ? new Date(sub.cancel_at * 1000).toISOString() : null;

    // Endereço escolhido no passo "Onde entregar"
    let enderecoSnapshot: Record<string, unknown> | null = null;
    const enderecoId = meta.endereco_id || null;
    if (enderecoId) {
      const { data: end } = await supabaseAdmin
        .from("enderecos")
        .select("*")
        .eq("id", enderecoId)
        .maybeSingle();
      if (end) {
        enderecoSnapshot = {
          destinatario: meta.destinatario || null,
          cep: (end as any).cep,
          logradouro: (end as any).logradouro,
          numero: (end as any).numero,
          complemento: (end as any).complemento,
          bairro: (end as any).bairro,
          cidade: (end as any).cidade,
          estado: (end as any).estado,
        };
      }
    }

    const { data: existing } = await supabaseAdmin
      .from("assinaturas")
      .select("id, endereco_entrega")
      .eq("stripe_subscription_id", sub.id)
      .maybeSingle();

    if (existing) {
      const patch: Record<string, unknown> = {
        status: localStatus,
        proxima_entrega: proxima,
        cancela_em: cancelaEm,
        stripe_price_id: priceId,
        preco: unitAmount / 100,
      };
      // Não sobrescreve um endereço já informado pelo cliente
      if (enderecoSnapshot && !(existing as any).endereco_entrega) {
        patch.endereco_entrega = enderecoSnapshot;
        patch.endereco_id = enderecoId;
        if (meta.telefone) patch.telefone_contato = meta.telefone;
      }
      await supabaseAdmin.from("assinaturas").update(patch).eq("id", (existing as any).id);
      console.log(`🔁 Assinatura ${sub.id} atualizada (${localStatus})`);
      return (existing as any).id;
    }

    const { data: inserted } = await supabaseAdmin
      .from("assinaturas")
      .insert({
        user_id: userId,
        tipo: (meta.tipo || "mensal") as any,
        preco: unitAmount / 100,
        moagem: (meta.moagem || "media") as any,
        cafe_surpresa: meta.cafe_surpresa === "true",
        produto_id: meta.produto_id || null,
        stripe_subscription_id: sub.id,
        stripe_price_id: priceId,
        status: localStatus,
        proxima_entrega: proxima,
        cancela_em: cancelaEm,
        endereco_id: enderecoId,
        endereco_entrega: enderecoSnapshot,
        telefone_contato: meta.telefone || null,
      })
      .select("id")
      .maybeSingle();

    console.log(`✨ Assinatura ${sub.id} criada para user ${userId}`);
    return (inserted as any)?.id ?? null;
  }



  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  let event: Stripe.Event;

  // WHY: fail-closed. Sem segredo ou sem assinatura, qualquer POST poderia
  // forjar checkout.session.completed e marcar pedidos como "pago".
  if (!webhookSecret || !sig) {
    console.error("❌ Webhook rejeitado: STRIPE_WEBHOOK_SECRET ausente ou stripe-signature ausente");
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err: any) {
    console.error("❌ Webhook signature verification failed:", err.message);
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  console.log(`📨 Stripe event: ${event.type} (${event.id})`);

  // Idempotência: se este event.id já foi processado, retorna 200 sem reexecutar.
  // Usa unique constraint em webhook_events.event_id para atomicidade.
  const { error: dupErr } = await supabaseAdmin
    .from("webhook_events")
    .insert({ event_id: event.id, provider: "stripe", event_type: event.type });
  if (dupErr) {
    if ((dupErr as any).code === "23505") {
      console.log(`↩️ Event ${event.id} já processado — ignorando duplicata`);
      return new Response(JSON.stringify({ received: true, duplicate: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.warn(`⚠️ Falha ao registrar webhook_event ${event.id}:`, dupErr.message);
    // Continua o processamento — melhor executar do que perder um evento
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        const pedidoId = session.metadata?.pedido_id;
        if (!pedidoId) break;
        // Pix e outros métodos assíncronos: só marca pago quando o Stripe confirma
        if (session.payment_status !== "paid") {
          console.log(`⏳ Pedido ${pedidoId} aguardando pagamento (${session.payment_status})`);
          break;
        }

        // Idempotency: skip if already processed
        const { data: existing } = await supabaseAdmin
          .from("pedidos")
          .select("id, status, stripe_payment_intent")
          .eq("id", pedidoId)
          .maybeSingle();

        if (!existing) {
          console.warn(`⚠️ Pedido ${pedidoId} não encontrado`);
          break;
        }

        if (existing.status === "pago" || existing.status === "confirmado") {
          console.log(`↩️ Pedido ${pedidoId} já processado (status=${existing.status})`);
          break;
        }

        // Update order status to "pago" (matches new enum)
        const { error: updErr } = await supabaseAdmin
          .from("pedidos")
          .update({
            status: "pago",
            stripe_payment_intent: session.payment_intent as string,
          })
          .eq("id", pedidoId);

        if (updErr) {
          console.error(`❌ Erro ao atualizar pedido ${pedidoId}:`, updErr.message);
          throw updErr;
        }
        console.log(`✅ Pedido ${pedidoId} marcado como pago`);

        // Decrement stock
        const { data: orderItems } = await supabaseAdmin
          .from("itens_pedido")
          .select("produto_id, variante_id, quantidade")
          .eq("pedido_id", pedidoId);

        if (orderItems) {
          for (const item of orderItems) {
            if (item.variante_id) {
              const { data: variante } = await supabaseAdmin
                .from("variantes")
                .select("estoque")
                .eq("id", item.variante_id)
                .maybeSingle();
              if (variante) {
                await supabaseAdmin
                  .from("variantes")
                  .update({ estoque: Math.max(0, variante.estoque - item.quantidade) })
                  .eq("id", item.variante_id);
              }
            }
            const { data: produto } = await supabaseAdmin
              .from("produtos")
              .select("estoque")
              .eq("id", item.produto_id)
              .maybeSingle();
            if (produto) {
              await supabaseAdmin
                .from("produtos")
                .update({ estoque: Math.max(0, produto.estoque - item.quantidade) })
                .eq("id", item.produto_id);
            }
          }
          console.log(`📦 Estoque decrementado para pedido ${pedidoId}`);
        }

        // Send confirmation email (customer) + notification (owner)
        const { data: pedido } = await supabaseAdmin
          .from("pedidos")
          .select("*, itens_pedido(count)")
          .eq("id", pedidoId)
          .single();

        if (pedido) {
          const email = pedido.email_visitante || session.customer_email;
          const totalFmt = Number(pedido.total).toFixed(2).replace(".", ",");
          const paymentMethod = pedido.metodo_pagamento === "pix" ? "Pix" : "Cartão";
          const itemCount = pedido.itens_pedido?.[0]?.count || 0;

          if (email) {
            try {
              await supabaseAdmin.functions.invoke("send-email", {
                body: {
                  type: "order_confirmation",
                  to: email,
                  data: { orderId: pedidoId, total: totalFmt, paymentMethod, itemCount },
                },
              });
            } catch (e: any) {
              console.error("⚠️ Falha ao enviar email de confirmação:", e.message);
            }
          }

          // Notify the store owner
          const ownerEmail = Deno.env.get("OWNER_EMAIL") || "pauloposteral@hotmail.com";
          try {
            await supabaseAdmin.functions.invoke("send-email", {
              body: {
                type: "admin_new_order",
                to: ownerEmail,
                data: {
                  orderId: pedidoId,
                  total: totalFmt,
                  paymentMethod,
                  itemCount,
                  customerEmail: email || "—",
                  customerName: pedido.nome_cliente || pedido.nome_visitante || "",
                },
              },
            });
          } catch (e: any) {
            console.error("⚠️ Falha ao notificar dono:", e.message);
          }
        }
        break;
      }

      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const pedidoId = session.metadata?.pedido_id;
        if (pedidoId) {
          await supabaseAdmin
            .from("pedidos")
            .update({ status: "cancelado" })
            .eq("id", pedidoId)
            .eq("status", "pendente");
          console.log(`❌ Pedido ${pedidoId} cancelado (sessão expirada)`);
        }
        break;
      }

      case "charge.refunded":
      case "payment_intent.payment_failed": {
        const obj: any = event.data.object;
        const piId = obj.payment_intent || obj.id;
        if (piId) {
          const newStatus = event.type === "charge.refunded" ? "reembolsado" : "cancelado";
          await supabaseAdmin
            .from("pedidos")
            .update({ status: newStatus })
            .eq("stripe_payment_intent", piId);
          console.log(`🔄 Pedido(s) com PI ${piId} → ${newStatus}`);
        }
        break;
      }

      // ===== Subscription lifecycle (Clube La Régence) =====
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        await upsertAssinatura(sub);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await supabaseAdmin
          .from("assinaturas")
          .update({ status: "cancelada", cancela_em: new Date().toISOString() })
          .eq("stripe_subscription_id", sub.id);
        console.log(`🛑 Assinatura ${sub.id} cancelada`);
        break;
      }

      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice;
        const subId = invoiceSubscriptionId(inv as any);
        if (!subId) break;

        // Pagamento confirmado é o ÚNICO gatilho de ativação/criação de ciclo (RN-001).
        let sub: Stripe.Subscription | null = null;
        try {
          sub = await stripe.subscriptions.retrieve(subId);
        } catch (e) {
          console.warn(`⚠️ Não foi possível buscar a subscription ${subId}:`, e);
        }
        if (sub && !clubPlanOf(sub)) break;
        const assinaturaId = sub ? await upsertAssinatura(sub) : null;

        const fallbackId = assinaturaId
          ? assinaturaId
          : (
              await supabaseAdmin
                .from("assinaturas")
                .select("id")
                .eq("stripe_subscription_id", subId)
                .maybeSingle()
            ).data?.id;

        if (!fallbackId) {
          console.warn(`⚠️ Invoice paga para sub ${subId} sem assinatura local — reprocessar`);
          break;
        }

        // periodo_ref identifica o ciclo pago (idempotente por unique constraint)
        const line: any = (inv as any).lines?.data?.[0];
        const periodStart: number | undefined =
          line?.period?.start || (sub as any)?.current_period_start || (inv as any).period_start;
        const periodoRef = periodStart
          ? new Date(periodStart * 1000).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10);

        await ensureCicloAndNotify(fallbackId, periodoRef);
        console.log(`💳 Invoice paga · ciclo ${periodoRef} garantido para ${fallbackId}`);
        break;
      }

    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("❌ Webhook processing error:", error);
    // O Stripe reenvia o evento depois de um 500. Sem apagar o registro, o reenvio seria tratado como
    // duplicata e um pedido pago ficaria pendente para sempre.
    const { error: undoErr } = await supabaseAdmin.from("webhook_events").delete().eq("event_id", event.id);
    if (undoErr) console.error(`❌ Evento ${event.id} ficou marcado como processado:`, undoErr.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
