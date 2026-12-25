/** Marks a parcel as posted and tells the customer. One path for the store admin and for the LR PDV. */
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { notify } from "./notify.ts";
import { formatEndereco, getCustomer } from "./subscriptions.ts";

export interface Posting { transportadora: string; codigo: string; url?: string | null }
export type DispatchResult = { ok: true; emailed: boolean; hasEmail: boolean; already?: boolean } | { ok: false; error: string; status: number };

export async function dispatchOrder(supabase: SupabaseClient, pedidoId: string, posting: Posting): Promise<DispatchResult> {
  const { data: order, error } = await supabase.from("pedidos").select("id, order_number, status, user_id, email_visitante").eq("id", pedidoId).maybeSingle();
  if (error) return { ok: false, error: error.message, status: 500 };
  if (!order) return { ok: false, error: "Pedido não encontrado", status: 404 };

  const { error: failure } = await supabase.from("pedidos").update({ status: "enviado", codigo_rastreamento: posting.codigo }).eq("id", pedidoId);
  if (failure) return { ok: false, error: failure.message, status: 500 };
  await supabase.from("order_status_history").insert({
    pedido_id: pedidoId, status_anterior: order.status, status_novo: "enviado", observacao: `${posting.transportadora} · ${posting.codigo}`,
  });

  const email: string = order.email_visitante || (order.user_id ? (await getCustomer(order.user_id)).email : "");
  const emailed = email
    ? await notify({
      type: "order_shipped", to: email, pedidoId: order.id,
      data: { orderId: order.id, orderNumber: order.order_number, trackingCode: posting.codigo, carrier: posting.transportadora, trackingUrl: posting.url || "" },
    })
    : false;
  return { ok: true, emailed, hasEmail: Boolean(email) };
}

export async function dispatchCycle(supabase: SupabaseClient, cicloId: string, posting: Posting): Promise<DispatchResult> {
  const { data: cycle, error } = await supabase.from("assinatura_ciclos").select("id, status, user_id, assinatura_id, endereco_snapshot").eq("id", cicloId).maybeSingle();
  if (error) return { ok: false, error: error.message, status: 500 };
  if (!cycle) return { ok: false, error: "Ciclo não encontrado", status: 404 };
  if (cycle.status === "shipped") return { ok: true, emailed: false, hasEmail: true, already: true };

  const { error: failure } = await supabase.from("assinatura_ciclos").update({
    status: "shipped", despachado_em: new Date().toISOString(), transportadora: posting.transportadora, codigo_rastreio: posting.codigo, url_rastreio: posting.url || null,
  }).eq("id", cicloId);
  if (failure) return { ok: false, error: failure.message, status: 500 };

  const customer = await getCustomer(cycle.user_id);
  const emailed = customer.email
    ? await notify({
      type: "subscription_shipped", to: customer.email, assinaturaId: cycle.assinatura_id, cicloId,
      data: {
        nome: customer.primeiroNome, transportadora: posting.transportadora, codigoRastreio: posting.codigo, urlRastreio: posting.url || "",
        endereco: cycle.endereco_snapshot ? formatEndereco(cycle.endereco_snapshot) : "",
      },
    })
    : false;
  return { ok: true, emailed, hasEmail: Boolean(customer.email) };
}
