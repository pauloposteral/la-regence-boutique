import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { serverReason } from "@/lib/functionError";
import { formatBRL } from "@/lib/money";
import { getStatusProgress, STATUS_LABELS, STATUS_TERMINAL, type StatusPedido } from "@/lib/orderStatus";
import { reorder } from "@/lib/reorder";
import PanelMessage, { PanelLoading } from "./PanelMessage";
import TrackingCode from "./TrackingCode";

const CANCELLABLE: readonly StatusPedido[] = ["pendente", "pago", "confirmado", "preparando", "torrando", "embalando"];
const DATE = { day: "numeric", month: "long", year: "numeric" } as const;

async function loadOrders(userId: string) {
  const { data, error } = await supabase
    .from("pedidos")
    .select("id, order_number, status, total, created_at, codigo_rastreamento, itens_pedido(produto_id, quantidade, produtos(nome, slug, preco, preco_promocional, estoque, ativo, produto_imagens(url, alt_text, principal)), variantes(id, moagem, peso, preco, estoque))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

type Order = Awaited<ReturnType<typeof loadOrders>>[number];

const OrdersPanel = ({ userId }: { userId: string }) => {
  const { addItem, openCart } = useCart();
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const { data: orders = [], isLoading, isError } = useQuery({ queryKey: ["pedidos", userId], queryFn: () => loadOrders(userId) });

  const buyAgain = (order: Order) => {
    const { items, missing } = reorder(order.itens_pedido);
    items.forEach(addItem);
    if (missing.length > 0) toast.error(`${missing.join(", ")}: não temos mais no momento.`);
    if (items.length > 0) openCart();
  };

  const cancel = async (id: string) => {
    setCancelling(id);
    try {
      const { data, error } = await supabase.functions.invoke("cancel-order", { body: { pedido_id: id } });
      if (error) throw error;
      if (data?.devolucaoPendente) {
        toast.warning(data.avisado ? "Pedido cancelado, mas o valor ainda não voltou. A equipe já foi avisada e vai devolver." : "Pedido cancelado, mas o valor ainda não voltou. Fale com a gente no WhatsApp.", { duration: 12_000 });
      } else {
        toast.success(data?.refunded ? "Pedido cancelado. O reembolso foi pedido ao banco." : "Pedido cancelado.");
      }
      await queryClient.invalidateQueries({ queryKey: ["pedidos", userId] });
    } catch (cause: unknown) {
      console.error("[conta] cancelar pedido", cause);
      toast.error(await serverReason(cause, "Não deu para cancelar agora. Fale com a gente no WhatsApp."));
    } finally {
      setCancelling(null);
    }
  };

  if (isLoading) return <PanelLoading />;
  if (isError) return <PanelMessage title="Seus pedidos não carregaram" text="Confira a internet e abra esta página de novo." />;
  if (orders.length === 0) return <PanelMessage title="Nenhum pedido ainda" text="Quando você comprar, o andamento aparece aqui, da torra até a entrega." action={{ label: "Ver os cafés", to: "/cafes" }} />;

  return (
    <ul className="divide-y divide-cream-500">
      {orders.map((order) => {
        const stopped = STATUS_TERMINAL.includes(order.status) && order.status !== "entregue";
        return (
          <li key={order.id} className="py-5 lg:py-7">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="type-sub text-plum">{STATUS_LABELS[order.status]}</h2>
              <p className="shrink-0 font-body text-lg font-semibold tabular-nums text-brown-dark">{formatBRL(order.total)}</p>
            </div>
            {!stopped && (
              <div className="mt-2.5 h-1 rounded-full bg-cream-500" aria-hidden="true">
                <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(4, getStatusProgress(order.status) * 100)}%` }} />
              </div>
            )}
            <p className="mt-3 font-body text-base leading-snug text-brown">{order.itens_pedido.map((item) => `${item.quantidade} × ${item.produtos?.nome ?? "Produto"}`).join(", ")}</p>
            <p className="mt-0.5 font-body text-[15px] text-muted-foreground">Pedido {order.order_number ?? order.id.slice(0, 8).toUpperCase()}, {new Date(order.created_at).toLocaleDateString("pt-BR", DATE)}</p>
            {order.codigo_rastreamento && <TrackingCode code={order.codigo_rastreamento} />}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => buyAgain(order)}>Comprar de novo</Button>
              {CANCELLABLE.includes(order.status) && (
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="ghost" disabled={cancelling === order.id}>{cancelling === order.id ? "Cancelando…" : "Cancelar"}</Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="type-sub text-plum">Cancelar este pedido?</AlertDialogTitle>
                      <AlertDialogDescription className="font-body text-base text-brown">Se ele já foi pago, o valor volta para o mesmo meio de pagamento em 5 a 10 dias úteis.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Manter o pedido</AlertDialogCancel>
                      <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => void cancel(order.id)}>Cancelar pedido</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default OrdersPanel;
