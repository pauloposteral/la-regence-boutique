import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import Notice from "@/components/Notice";
import SEOHead from "@/components/SEOHead";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { trackPurchase } from "@/lib/analytics";
import { quickOrderLink } from "@/lib/quickBuy";

const PagamentoSucessoPage = () => {
  const { clearCart } = useCart();
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get("pedido");
  const trackedRef = useRef(false);

  useEffect(() => {
    // The quick purchase never touched the cart: what is there still waits for the customer.
    if (!quickOrderLink(pedidoId)) clearCart();
  }, [clearCart, pedidoId]);

  // Fire purchase event once per pedido (uses sessionStorage as idempotency guard)
  useEffect(() => {
    if (!pedidoId || trackedRef.current) return;
    const key = `purchase_tracked_${pedidoId}`;
    if (sessionStorage.getItem(key)) return;
    trackedRef.current = true;

    (async () => {
      const { data: pedido } = await supabase
        .from("pedidos")
        .select("total, itens_pedido(produto_id, quantidade, preco_unitario, produtos(nome))")
        .eq("id", pedidoId)
        .maybeSingle();
      if (!pedido) return;
      const items = (pedido.itens_pedido || []).map((it) => ({
        id: it.produto_id,
        name: it.produtos?.nome || "Produto",
        price: Number(it.preco_unitario),
        quantity: it.quantidade,
      }));
      trackPurchase(pedidoId, Number(pedido.total), items);
      sessionStorage.setItem(key, "1");
    })();
  }, [pedidoId]);

  return (
    <Layout>
      <SEOHead title="Pedido recebido" noIndex />
      <Notice
        pose="festa"
        title="Pedido recebido"
        actions={
          <>
            <Button asChild size="lg"><Link to={pedidoId ? `/rastreio?pedido=${pedidoId.slice(0, 8).toUpperCase()}` : "/rastreio"}>Acompanhar o pedido</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/assinatura">Receber todo mês</Link></Button>
          </>
        }
      >
        <p>Obrigado pela compra. Quando o pagamento cair, a confirmação chega no seu e-mail. O código de rastreio vai no dia do envio.</p>
        {pedidoId && <p className="text-base">Código do pedido: <strong className="font-semibold text-brown-dark">{pedidoId.slice(0, 8).toUpperCase()}</strong></p>}
      </Notice>
    </Layout>
  );
};

export default PagamentoSucessoPage;
