import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "npm:stripe@18.5.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.57.2";
import { checkRateLimit, callerKey } from "../_shared/rateLimit.ts";
import { requireAmount, allocateCheckoutCents, amountCents, checkoutTotals, pickFreeShippingRule } from "../_shared/checkoutAmounts.ts";
import { buildDeliveryRecord, type ShippingChoice } from "../_shared/orderRecipient.ts";
import { freeShippingService, offeredServices } from "../_shared/shippingServices.ts";
import { pixCodeOf, pixIntent, publishableKey } from "../_shared/insidePayment.ts";

interface FreteGratisRegra { nome: string; uf: string | null; valor_minimo: number | string }
interface FreteOpcao { id: string | number; name: string; price: string | number; error?: unknown; company?: { name?: string } | string }
interface CheckoutItemInput { produtoId: string; varianteId?: string | null; quantidade: number; nome?: string; moagem?: string }
interface ProdutoRow { id: string; nome: string; preco: number | string; preco_promocional: number | string | null; estoque: number; ativo: boolean; peso_padrao: number | string | null }
interface VarianteRow { id: string; preco: number | string; estoque: number; ativo: boolean; produto_id: string; peso: number | string | null }
interface ValidatedItem extends CheckoutItemInput { nome: string; unitPrice: number; pesoKg: number; lineSubtotal: number }

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// === Server-side business rules (single source of truth) ===
const FALLBACK_FRETE_GRATIS_MIN = 150; // usado apenas se a tabela regras_frete_gratis estiver vazia
const FRETE_FALLBACK = 19.90;

async function isFreteGratisPorRegra(
  supabase: SupabaseClient,
  subtotal: number,
  uf?: string,
): Promise<{ free: boolean; nome: string | null }> {
  try {
    const { data } = await supabase
      .from("regras_frete_gratis")
      .select("nome, uf, valor_minimo")
      .eq("ativa", true);
    const regras: FreteGratisRegra[] = Array.isArray(data) ? data : [];
    const r = pickFreeShippingRule(regras, subtotal, uf, FALLBACK_FRETE_GRATIS_MIN);
    return { free: r.free, nome: r.regra?.nome ?? null };
  } catch (e) {
    console.error("[create-checkout] isFreteGratisPorRegra erro", e);
    const r = pickFreeShippingRule([], subtotal, uf, FALLBACK_FRETE_GRATIS_MIN);
    return { free: r.free, nome: r.regra?.nome ?? null };
  }
}

// Melhor Envio (server-side revalidation)
const ME_BASE = "https://melhorenvio.com.br/api/v2";
const CEP_ORIGEM = "16901100";
const CAIXA = { width: 11, height: 6, length: 16 };
const PESO_PADRAO_KG = 0.25;
const UA_ME = "La Regence Cafes (contato@cafelaregence.com.br)";

function round2(n: number) {
  return amountCents(n) / 100;
}

async function calcularFreteServidor(
  cepDestino: string,
  produtos: Array<{ preco: number; peso_kg: number; quantidade: number }>,
): Promise<FreteOpcao[]> {
  const token = Deno.env.get("MELHOR_ENVIO_TOKEN");
  if (!token) return [];
  const meProducts = produtos.map((p, idx) => ({
    id: String(idx + 1),
    width: CAIXA.width,
    height: CAIXA.height,
    length: CAIXA.length,
    weight: Number((p.peso_kg || PESO_PADRAO_KG).toFixed(3)),
    insurance_value: Number((p.preco * p.quantidade).toFixed(2)),
    quantity: p.quantidade,
  }));
  try {
    const res = await fetch(`${ME_BASE}/me/shipment/calculate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": UA_ME,
      },
      body: JSON.stringify({
        from: { postal_code: CEP_ORIGEM },
        to: { postal_code: cepDestino },
        products: meProducts,
      }),
    });
    if (!res.ok) {
      console.error("[create-checkout] ME erro", res.status, await res.text());
      return [];
    }
    const raw: unknown = await res.json();
    return (Array.isArray(raw) ? raw as FreteOpcao[] : []).filter((s) => !s.error && s.price);
  } catch (e) {
    console.error("[create-checkout] ME exception", e);
    return [];
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limit: 10 checkout attempts / minute / IP (or user when authed)
    const rlKey = callerKey(req, "checkout");
    const allowed = await checkRateLimit(rlKey, 10, 60);
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: "Muitas tentativas de pagamento. Aguarde 1 minuto e tente novamente." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const {
      items: rawItems,
      form,
      cupomCodigo,            // server validates the code, NOT the discount value
      metodoPagamento,
      freteServicoId,         // id do serviço Melhor Envio escolhido
      idempotencyKey,
      expectedTotal,          // client total: drift detection only, never used for charging
      dentro,                 // true when the page can show the payment without leaving the store
    } = body;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new Error("Carrinho vazio");
    }
    const items: CheckoutItemInput[] = rawItems;
    if (!form?.email) {
      throw new Error("E-mail é obrigatório");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Authenticated user (optional — guest checkout allowed)
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const { data } = await supabaseAdmin.auth.getUser(token);
      userId = data.user?.id ?? null;
    }

    // === 1. Fetch authoritative prices from DB ===
    const produtoIds = [...new Set(items.map((i) => i.produtoId))];
    const varianteIds = items.filter((i) => i.varianteId).map((i) => i.varianteId);

    const { data: produtos, error: prodErr } = await supabaseAdmin
      .from("produtos")
      .select("id, nome, preco, preco_promocional, estoque, ativo, peso_padrao")
      .in("id", produtoIds);
    if (prodErr) throw prodErr;

    let variantes: VarianteRow[] = [];
    if (varianteIds.length > 0) {
      const { data: v, error: varErr } = await supabaseAdmin
        .from("variantes")
        .select("id, preco, estoque, ativo, produto_id, peso")
        .in("id", varianteIds);
      if (varErr) throw varErr;
      variantes = v || [];
    }

    const prodMap = new Map(((produtos || []) as ProdutoRow[]).map((p) => [p.id, p]));
    const varMap = new Map(variantes.map((v) => [v.id, v]));

    // === 2. Recalculate subtotal + validate stock from server data ===
    let subtotal = 0;
    const validatedItems: ValidatedItem[] = [];

    for (const item of items) {
      if (!Number.isSafeInteger(item.quantidade) || item.quantidade <= 0) throw new Error("Quantidade inválida");
      const produto = prodMap.get(item.produtoId);
      if (!produto || !produto.ativo) {
        throw new Error(`Produto indisponível: ${item.nome || item.produtoId}`);
      }

      let unitPrice: number;
      let stock: number;
      let pesoKg: number = Number(produto.peso_padrao) || PESO_PADRAO_KG;

      // Promoção é proporcional ao preço base — aplica o mesmo desconto à variante
      const basePrice = requireAmount(produto.preco);
      const offerPrice = produto.preco_promocional == null ? null : requireAmount(produto.preco_promocional);
      if (basePrice <= 0 || (offerPrice != null && offerPrice > basePrice)) throw new Error("Preço inválido");
      const promoRatio = offerPrice != null
        ? offerPrice / basePrice
        : null;

      if (item.varianteId) {
        const variante = varMap.get(item.varianteId);
        if (!variante || !variante.ativo || variante.produto_id !== produto.id) {
          throw new Error(`Variante indisponível para "${produto.nome}"`);
        }
        unitPrice = requireAmount(variante.preco);
        if (promoRatio != null && unitPrice !== offerPrice) unitPrice = round2(unitPrice * promoRatio);
        // Every grind comes out of the same bags, so the product total is also a limit.
        stock = Math.min(variante.estoque, produto.estoque);
        if (variante.peso) pesoKg = Number(variante.peso);
      } else {
        unitPrice = offerPrice ?? basePrice;
        stock = produto.estoque;
      }

      if (pesoKg > 10) pesoKg = pesoKg / 1000; // normaliza gramas → kg

      if (stock < item.quantidade) {
        throw new Error(`Estoque insuficiente para "${produto.nome}". Disponível: ${stock}`);
      }

      const lineSubtotal = round2(unitPrice * item.quantidade);
      subtotal += lineSubtotal;
      validatedItems.push({
        ...item,
        nome: produto.nome,
        unitPrice,
        pesoKg,
        lineSubtotal,
      });
    }

    for (const [produtoId, produto] of prodMap) {
      const pedidos = validatedItems.filter((item) => item.produtoId === produtoId).reduce((sum, item) => sum + item.quantidade, 0);
      if (pedidos > produto.estoque) throw new Error(`Estoque insuficiente para "${produto.nome}". Disponível: ${produto.estoque}`);
    }

    subtotal = round2(subtotal);

    // === 3. Coupon — read-only preview first (STABLE RPC, nothing reserved) ===
    const reasonMap: Record<string, string> = {
      invalido: "Cupom inválido",
      expirado: "Cupom expirado",
      esgotado: "Cupom esgotado",
      valor_minimo: "Valor mínimo do cupom não atingido",
    };
    const codigoCupom = typeof cupomCodigo === "string" ? cupomCodigo.trim() : "";
    let cupomId: string | null = null;
    let desconto = 0;
    let cupomTipo: string | null = null;
    if (codigoCupom.length > 0) {
      const { data: preview, error: prevErr } = await supabaseAdmin.rpc("preview_coupon", {
        _codigo: codigoCupom,
        _subtotal: subtotal,
      });
      if (prevErr) throw prevErr;
      const p = Array.isArray(preview) ? preview[0] : preview;
      if (!p || p.motivo !== "ok") throw new Error(reasonMap[p?.motivo] || "Cupom inválido");
      cupomTipo = (p.tipo as string) || "desconto";
      desconto = cupomTipo === "frete_gratis" ? 0 : requireAmount(p.desconto);
      if (desconto > subtotal) throw new Error("Desconto inválido");
    }

    // === 4. Pix discount (applied on subtotal-after-coupon) ===
    const isPix = metodoPagamento === "pix";
    const discounted = checkoutTotals(subtotal, desconto, 0, isPix);
    const pixDescontoValor = discounted.pixDiscount;
    const subtotalAposDescontos = discounted.merchandiseTotal;

    const cupomZeraFrete = cupomTipo === "frete_gratis";

    // === 5. Server-side shipping — revalidate with Melhor Envio ===
    const { free: freteGratisAtingido, nome: regraFreteNome } = await isFreteGratisPorRegra(
      supabaseAdmin,
      subtotalAposDescontos,
      form?.estado,
    );

    let custoFrete = 0;
    // The service the customer chose, kept so the order says how it should travel (free shipping included).
    const freeService = freeShippingService(freteServicoId);
    const envio: ShippingChoice = {
      id: freeService.id,
      name: freeService.downgraded ? "Correios · PAC" : [form.freteCompany, form.freteNome].filter((part) => typeof part === "string" && part).join(" · ")
        || (cupomZeraFrete ? `Frete grátis (cupom ${codigoCupom})` : regraFreteNome || "Frete grátis"),
      days: typeof form.fretePrazo === "string" ? form.fretePrazo : null,
    };

    if (!freteGratisAtingido && !cupomZeraFrete) {
      const cepDestino = (form?.cep || "").replace(/\D/g, "");
      if (cepDestino.length !== 8) throw new Error("CEP inválido");

      const produtosParaFrete = validatedItems.map((i) => ({
        preco: i.unitPrice,
        peso_kg: i.pesoKg,
        quantidade: i.quantidade,
      }));
      const opcoes = offeredServices(await calcularFreteServidor(cepDestino, produtosParaFrete), false);

      if (opcoes.length === 0) {
        custoFrete = FRETE_FALLBACK;
        envio.name = "Envio padrão";
      } else {
        const escolhido = freteServicoId
          ? opcoes.find((o) => String(o.id) === String(freteServicoId))
          : null;
        const selecionado = escolhido || opcoes.sort(
          (a, b) => Number(a.price) - Number(b.price)
        )[0];
        custoFrete = round2(requireAmount(selecionado.price));
        envio.id = String(selecionado.id);
        envio.name = `${typeof selecionado.company === "string" ? selecionado.company : selecionado.company?.name || ""} · ${selecionado.name}`.trim();
      }
    }

    const total = checkoutTotals(subtotal, desconto, custoFrete, isPix).total;
    const entrega = buildDeliveryRecord(form, envio);

    // === 5.b Drift check BEFORE consuming the coupon or creating order/session ===
    if (expectedTotal != null && amountCents(expectedTotal) !== amountCents(total)) {
      return new Response(
        JSON.stringify({
          error: "O total foi recalculado. Revise frete e valores antes de pagar.",
          code: "total_drift",
          validated: { subtotal, desconto, pixDesconto: pixDescontoValor, frete: custoFrete, total },
        }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // === 5.c Atomic coupon redeem — only now, right before creating the order ===
    if (codigoCupom.length > 0) {
      const { data: redeem, error: cupErr } = await supabaseAdmin.rpc("redeem_coupon", {
        _codigo: codigoCupom,
        _subtotal: subtotal,
      });
      if (cupErr) throw cupErr;
      const r = Array.isArray(redeem) ? redeem[0] : redeem;
      if (!r || r.motivo !== "ok") throw new Error(reasonMap[r?.motivo] || "Cupom inválido");
      const redeemed = cupomTipo === "frete_gratis" ? 0 : requireAmount(r.desconto);
      if (amountCents(redeemed) !== amountCents(desconto)) throw new Error("Cupom alterado durante o checkout. Tente novamente.");
      cupomId = r.cupom_id;
    }

    // === 6. Create order with server-validated values ===
    const { data: pedido, error: pedidoError } = await supabaseAdmin
      .from("pedidos")
      .insert({
        user_id: userId,
        email_visitante: userId ? null : form.email,
        subtotal,
        desconto: round2(desconto + pixDescontoValor),
        frete: custoFrete,
        total,
        metodo_pagamento: isPix ? "pix" : "card",
        presente: form.presente || false,
        mensagem_presente: form.mensagemPresente || null,
        endereco_entrega: entrega,
        cupom_id: cupomId,
      })
      .select("id")
      .single();
    if (pedidoError) throw pedidoError;

    const itensInsert = validatedItems.map((item) => ({
      pedido_id: pedido.id,
      produto_id: item.produtoId,
      variante_id: item.varianteId || null,
      quantidade: item.quantidade,
      preco_unitario: item.unitPrice,
      subtotal: item.lineSubtotal,
    }));

    const { error: itensError } = await supabaseAdmin.from("itens_pedido").insert(itensInsert);
    if (itensError) throw itensError;

    // === 7. Stripe session — line items use server-validated prices ===
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
      apiVersion: "2025-08-27.basil",
    });

    const validated = { subtotal, desconto, pixDesconto: pixDescontoValor, frete: custoFrete, total };
    const reply = (extra: Record<string, unknown>) => new Response(
      JSON.stringify({ pedidoId: pedido.id, validated, ...extra }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );

    // === 6.b Pix inside the store: the code comes in this same answer. Anything unexpected falls back to the page of Stripe below.
    if (dentro === true && isPix) {
      try {
        const intent = await stripe.paymentIntents.create(
          pixIntent({ id: pedido.id, cents: amountCents(total), name: String(form.nome || form.email), email: form.email }),
          idempotencyKey ? { idempotencyKey: `${idempotencyKey}-pix` } : undefined,
        );
        const pix = pixCodeOf(intent);
        if (pix) {
          const { error: keepError } = await supabaseAdmin.from("pedidos").update({ stripe_payment_intent: intent.id }).eq("id", pedido.id);
          if (keepError) throw keepError;
          return reply({ pix });
        }
        // WHY cancel: two ways of paying the same order must never be open at the same time.
        await stripe.paymentIntents.cancel(intent.id);
        console.warn("[create-checkout] Pix sem código, seguindo para a página do Stripe", intent.status);
      } catch (cause) {
        console.error("[create-checkout] Pix dentro da loja", cause);
      }
    }

    const allocatedCents = allocateCheckoutCents(validatedItems, subtotalAposDescontos);
    const lineItems = validatedItems.map((item, index: number) => {
      return {
        price_data: {
          currency: "brl",
          product_data: {
            name: item.nome,
            description: [`Quantidade: ${item.quantidade}`, item.moagem ? `Moagem: ${item.moagem}` : ""].filter(Boolean).join(" · "),
          },
          unit_amount: allocatedCents[index],
        },
        quantity: 1,
      };
    });

    if (custoFrete > 0) {
      lineItems.push({
        price_data: {
          currency: "brl",
          product_data: { name: "Frete", description: "Entrega do pedido" },
          unit_amount: amountCents(custoFrete),
        },
        quantity: 1,
      });
    }

    const FALLBACK_ORIGIN = "https://www.cafelaregence.com.br";
    const reqOrigin = req.headers.get("origin") || "";
    const allowedOrigin =
      /^https:\/\/(www\.)?cafelaregence\.com\.br$/.test(reqOrigin) ||
      /^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(reqOrigin) ||
      /^http:\/\/localhost(:\d+)?$/.test(reqOrigin);
    const origin = allowedOrigin ? reqOrigin : FALLBACK_ORIGIN;

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      line_items: lineItems,
      mode: "payment",
      success_url: `${origin}/pagamento-sucesso?pedido=${pedido.id}`,
      cancel_url: `${origin}/pagamento-erro?pedido=${pedido.id}`,
      metadata: { pedido_id: pedido.id },
      payment_method_types: isPix ? ["pix"] : ["card"],
      ...(isPix ? { payment_method_options: { pix: { expires_after_seconds: 3600 } } } : {}),
      customer_email: form.email,
    };

    // === 7.b Card fields inside the store, when the public key of the account is configured.
    const publicKey = dentro === true && !isPix ? publishableKey(Deno.env.get("STRIPE_PUBLISHABLE_KEY")) : null;
    if (publicKey) {
      delete sessionConfig.success_url;
      delete sessionConfig.cancel_url;
      sessionConfig.ui_mode = "custom";
      sessionConfig.return_url = `${origin}/pagamento-sucesso?pedido=${pedido.id}`;
    }

    const session = await stripe.checkout.sessions.create(
      sessionConfig,
      idempotencyKey ? { idempotencyKey } : undefined
    );

    await supabaseAdmin
      .from("pedidos")
      .update({ stripe_session_id: session.id })
      .eq("id", pedido.id);

    // Server-validated values go back in `validated`, so the client can compare them with what it showed.
    return publicKey && session.client_secret
      ? reply({ card: { clientSecret: session.client_secret, publishableKey: publicKey } })
      : reply({ url: session.url });
  } catch (error: unknown) {
    console.error("Checkout error:", error);
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message ?? "Erro no checkout";
    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
