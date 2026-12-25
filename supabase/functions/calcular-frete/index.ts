import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { requireAmount, amountCents, pickFreeShippingRule, freeShippingBase } from "../_shared/checkoutAmounts.ts";
import { offeredServices } from "../_shared/shippingServices.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Business constants
const CEP_ORIGEM = "16901100"; // Andradina/SP
const PESO_PADRAO_KG = 0.25; // 250g padrão
const CAIXA = { width: 11, height: 6, length: 16 }; // cm
// Fallback usado apenas se a tabela regras_frete_gratis estiver vazia
const FALLBACK_FRETE_GRATIS_MIN = 150;

const ME_BASE = "https://melhorenvio.com.br/api/v2";
const UA = "La Regence Cafes (contato@cafelaregence.com.br)";

type IncomingItem = {
  produtoId?: string;
  varianteId?: string | null;
  quantidade: number;
  preco?: number;
};

interface FreteGratisRegra { nome: string; uf: string | null; valor_minimo: number | string }
interface ProdutoFreteRow { id: string; preco: number | string; preco_promocional: number | string | null; peso_padrao: number | string | null }
interface VarianteFreteRow { id: string; preco: number | string; peso: number | string | null; produto_id: string }
interface MEService { id: string | number; name: string; price: string | number; error?: unknown; delivery_time?: number | string; delivery_range?: unknown; company?: { name?: string; picture?: string } }

type MEProduct = {
  id: string;
  width: number;
  height: number;
  length: number;
  weight: number; // kg
  insurance_value: number;
  quantity: number;
};

function onlyDigits(s: string): string {
  return (s || "").replace(/\D/g, "");
}

async function evaluateFreeShipping(
  supabase: SupabaseClient,
  base: number,
  uf?: string,
): Promise<{ free: boolean; regra: { nome: string; uf: string | null; valor_minimo: number } | null }> {
  try {
    const { data } = await supabase
      .from("regras_frete_gratis")
      .select("nome, uf, valor_minimo, prioridade")
      .eq("ativa", true)
      .order("prioridade", { ascending: true });
    const regras: FreteGratisRegra[] = Array.isArray(data) ? data : [];
    return pickFreeShippingRule(regras, base, uf, FALLBACK_FRETE_GRATIS_MIN);
  } catch (e) {
    console.error("[calcular-frete] evaluateFreeShipping erro", e);
    return pickFreeShippingRule([], base, uf, FALLBACK_FRETE_GRATIS_MIN);
  }
}

/** Read-only coupon preview (STABLE RPC): never reserves or consumes the coupon. */
async function previewCoupon(supabase: SupabaseClient, codigo: string, subtotal: number) {
  const { data, error } = await supabase.rpc("preview_coupon", { _codigo: codigo, _subtotal: subtotal });
  if (error) throw error;
  const r = Array.isArray(data) ? data[0] : data;
  if (!r || r.motivo !== "ok") return { valid: false, desconto: 0, tipo: null as string | null, motivo: r?.motivo ?? "invalido" };
  return { valid: true, desconto: r.tipo === "frete_gratis" ? 0 : requireAmount(r.desconto), tipo: (r.tipo as string) || "desconto", motivo: "ok" };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const token = Deno.env.get("MELHOR_ENVIO_TOKEN");
    if (!token) throw new Error("MELHOR_ENVIO_TOKEN não configurado");

    const body = await req.json().catch(() => ({}));
    const cepDestinoRaw: string = body.cep_destino || body.cep || "";
    const cepDestino = onlyDigits(cepDestinoRaw);
    if (cepDestino.length !== 8) throw new Error("CEP de destino inválido");

    const uf: string | undefined = body.estado;
    const items: IncomingItem[] = Array.isArray(body.items) ? body.items : [];
    const subtotalCliente = body.subtotal == null ? 0 : requireAmount(body.subtotal);
    const cupomCodigo: string = typeof body.cupom_codigo === "string" ? body.cupom_codigo.trim() : "";
    const isPix = body.metodo_pagamento === "pix";

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ==== Build products array ====
    const meProducts: MEProduct[] = [];
    let subtotalServidor = 0;

    if (items.length > 0) {
      const produtoIds = [...new Set(items.map((i) => i.produtoId).filter(Boolean) as string[])];
      const varianteIds = items.map((i) => i.varianteId).filter(Boolean) as string[];

      const { data: produtos } = await supabaseAdmin
        .from("produtos")
        .select("id, preco, preco_promocional, peso_padrao")
        .in("id", produtoIds);

      let variantes: VarianteFreteRow[] = [];
      if (varianteIds.length > 0) {
        const { data: v } = await supabaseAdmin
          .from("variantes")
          .select("id, preco, peso, produto_id")
          .in("id", varianteIds);
        variantes = v || [];
      }

      const prodMap = new Map(((produtos || []) as ProdutoFreteRow[]).map((p) => [p.id, p]));
      const varMap = new Map(variantes.map((v) => [v.id, v]));

      items.forEach((item, idx) => {
        if (!Number.isSafeInteger(item.quantidade) || item.quantidade <= 0) throw new Error("Quantidade inválida");
        const p = item.produtoId ? prodMap.get(item.produtoId) : null;
        if (!p) throw new Error("Produto indisponível");
        let pesoKg = Number(p.peso_padrao) || PESO_PADRAO_KG;
        const basePrice = requireAmount(p.preco);
        const offerPrice = p.preco_promocional == null ? null : requireAmount(p.preco_promocional);
        if (basePrice <= 0 || (offerPrice != null && offerPrice > basePrice)) throw new Error("Preço inválido");
        let preco = offerPrice ?? basePrice;
        if (item.varianteId) {
          const v = varMap.get(item.varianteId);
          if (!v || v.produto_id !== p.id) throw new Error("Variante indisponível");
          if (v) {
            if (v.peso) pesoKg = Number(v.peso);
            preco = requireAmount(v.preco);
            if (offerPrice != null && preco !== offerPrice) preco = amountCents(preco * offerPrice / basePrice) / 100;
          }
        }
        // Normalizar peso: se vier em gramas (>10) converter
        if (pesoKg > 10) pesoKg = pesoKg / 1000;
        subtotalServidor += amountCents(preco * item.quantidade) / 100;
        meProducts.push({
          id: String(idx + 1),
          width: CAIXA.width,
          height: CAIXA.height,
          length: CAIXA.length,
          weight: Number(pesoKg.toFixed(3)),
          insurance_value: Number((preco * item.quantidade).toFixed(2)),
          quantity: item.quantidade,
        });
      });
    }

    // Fallback: quando não vieram itens (ShippingCalculator da PDP)
    if (meProducts.length === 0) {
      const pesoKg = Number(body.peso_kg) || PESO_PADRAO_KG;
      const valor = body.valor_declarado == null ? 50 : requireAmount(body.valor_declarado);
      meProducts.push({
        id: "1",
        width: CAIXA.width,
        height: CAIXA.height,
        length: CAIXA.length,
        weight: pesoKg,
        insurance_value: valor,
        quantity: Number(body.quantidade) || 1,
      });
    }

    const subtotalEfetivo = subtotalServidor > 0 ? subtotalServidor : subtotalCliente;

    // ==== Call Melhor Envio ====
    const meRes = await fetch(`${ME_BASE}/me/shipment/calculate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": UA,
      },
      body: JSON.stringify({
        from: { postal_code: CEP_ORIGEM },
        to: { postal_code: cepDestino },
        products: meProducts,
      }),
    });

    if (!meRes.ok) {
      const txt = await meRes.text();
      console.error("[calcular-frete] Melhor Envio erro", meRes.status, txt);
      return new Response(
        JSON.stringify({ error: "Erro ao consultar transportadoras", status: meRes.status, details: txt }),
        { status: meRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const raw: unknown = await meRes.json();
    const services = (Array.isArray(raw) ? raw as MEService[] : []).filter((s) => !s.error && s.price);

    // Free shipping rules (dinâmicas via tabela regras_frete_gratis)
    // Same policy as create-checkout-payment: base = merchandise after coupon and Pix.
    let cupomInfo: Awaited<ReturnType<typeof previewCoupon>> | null = null;
    if (cupomCodigo) cupomInfo = await previewCoupon(supabaseAdmin, cupomCodigo, subtotalEfetivo);
    const descontoCupom = cupomInfo?.valid ? cupomInfo.desconto : 0;
    const baseFreteGratis = freeShippingBase(subtotalEfetivo, descontoCupom, isPix);
    const regraResult = await evaluateFreeShipping(supabaseAdmin, baseFreteGratis, uf);
    const cupomZeraFrete = cupomInfo?.valid === true && cupomInfo.tipo === "frete_gratis";
    const isFreeShipping = regraResult.free || cupomZeraFrete;
    const regraFrete = regraResult.regra;

    const options = offeredServices(services, isFreeShipping).map((s) => {
      const originalPrice = requireAmount(s.price);
      return {
        id: String(s.id),
        name: s.name,
        company: s.company?.name || "",
        company_picture: s.company?.picture || null,
        delivery_time: Number(s.delivery_time) || null,
        delivery_range: s.delivery_range || null,
        price: isFreeShipping ? 0 : originalPrice,
        original_price: originalPrice,
        free: isFreeShipping,
      };
    });

    // Sort by price then delivery time
    options.sort((a, b) => a.price - b.price || (a.delivery_time || 99) - (b.delivery_time || 99));

    return new Response(
      JSON.stringify({
        cep_origem: CEP_ORIGEM,
        cep_destino: cepDestino,
        subtotal: subtotalEfetivo,
        free_shipping: isFreeShipping,
        free_shipping_reason: cupomZeraFrete ? `Cupom ${cupomCodigo}` : regraFrete?.nome || null,
        free_shipping_rule: regraFrete,
        free_shipping_base: baseFreteGratis,
        coupon: cupomInfo ? { valid: cupomInfo.valid, motivo: cupomInfo.motivo, tipo: cupomInfo.tipo, desconto: descontoCupom } : null,
        payment_method: isPix ? "pix" : "card",
        options,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: unknown) {
    console.error("[calcular-frete] erro", err);
    return new Response(
      JSON.stringify({ error: (err instanceof Error && err.message) || "Erro ao calcular frete" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
