import { safeTrackingUrl } from "@/lib/trackingUrl";
import type { Tables } from "@/integrations/supabase/types";
import { GRIND_LABELS, type Grind } from "@/lib/grind";
import { readReport, storeDay, storeZone, matchesOrder, salesSummary, shippingLabel } from "@/lib/adminOrders";
import { formatBRL } from "@/lib/money";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Eye, Package, Download, Bell, Clock, Printer, TrendingUp, ShoppingCart, Award, Truck } from "lucide-react";
import { toast } from "sonner";
import { usePagination } from "@/hooks/usePagination";
import AdminPagination from "@/components/admin/AdminPagination";
import AddressDisplay from "@/components/admin/AddressDisplay";
import {
  STATUS_COLORS_ADMIN as STATUS_COLORS,
  STATUS_OPTIONS,
  STATUS_SHORT,
  type StatusPedido,
} from "@/lib/orderStatus";

type OrderItem = Tables<"itens_pedido"> & { produtos: { nome: string } | null; variantes: { moagem: Grind } | null };
type Order = Tables<"pedidos"> & { itens_pedido: OrderItem[] };

function itemTitle(item: OrderItem) {
  const grind = item.variantes?.moagem;
  return [item.produtos?.nome || "Produto", grind && GRIND_LABELS[grind]].filter(Boolean).join(" · ");
}

const AdminPedidos = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<{ initial: string | null; value: string } | null>(null);
  const [note, setNote] = useState({ value: "" });
  const nota = note.value;
  // Envio: rastreio é obrigatório e o e-mail sai no mesmo clique.
  const [shipOrder, setShipOrder] = useState<Order | null>(null);
  const [transportadora, setTransportadora] = useState("");
  const [codigoRastreio, setCodigoRastreio] = useState("");
  const [urlRastreio, setUrlRastreio] = useState("");
  const [shipping, setShipping] = useState(false);

  const { data: pedidos = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-pedidos"],
    queryFn: () => readReport((from, to) => supabase.from("pedidos")
      .select("*, itens_pedido(*, produtos(nome), variantes(moagem))", { count: "exact" })
      .order("created_at", { ascending: false }).order("id").range(from, to)),
  });

  const detailOrder = pedidos.find(order => order.id === detailId);
  const label = shippingLabel(detailOrder?.endereco_entrega);
  const { data: statusHistory = [], isError: historyError } = useQuery({
    queryKey: ["admin-order-history", detailId],
    enabled: Boolean(detailId),
    queryFn: async () => {
      const { data, error } = await supabase.from("order_status_history")
        .select("*").eq("pedido_id", detailId!).order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const refresh = () => {
    for (const key of ["admin-pedidos", "admin-pending-orders-count", "admin-dashboard-stats", "admin-all-pedidos-clientes", "admin-order-history"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const copyAddress = async () => {
    if (!label) return;
    try {
      await navigator.clipboard.writeText(label);
      toast.success("Endereço copiado");
    } catch {
      toast.error("O navegador bloqueou a cópia. Selecione o endereço manualmente.");
    }
  };

  const filtered = useMemo(() => {
    return pedidos.filter(p => {
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      const day = storeDay(p.created_at);
      if ((dateFrom && day < dateFrom) || (dateTo && day > dateTo)) return false;
      return matchesOrder(p, search);
    });
  }, [pedidos, search, filterStatus, dateFrom, dateTo]);

  const { revenue: summaryRevenue, average: summaryTicket, count: sales } = salesSummary(filtered);

  const { page, totalPages, paginated, next, prev, goTo, total } = usePagination(filtered, 20);

  const updateStatus = async (order: Order, status: StatusPedido) => {
    if (status === order.status) return;
    if (status === "enviado") {
      setShipOrder(order);
      setTransportadora("");
      setCodigoRastreio(order.codigo_rastreamento || "");
      setUrlRastreio("");
      return;
    }
    const { data, error } = await supabase.from("pedidos").update({ status })
      .eq("id", order.id).eq("status", order.status).select("id").single();
    refresh();
    if (error || !data) {
      toast.error("Não foi possível confirmar a mudança. Confira o status atual.");
      return;
    }
    toast.success("Status atualizado");
    if (status !== "entregue") return;
    // A gift recipient is not necessarily the buyer.
    if (!order.email_visitante) {
      toast.warning("Entrega registrada. E-mail do comprador indisponível neste painel.");
      return;
    }
    try {
      const result = await supabase.functions.invoke("send-email", {
        body: {
          type: "order_delivered", to: order.email_visitante,
          data: { orderId: order.id, trackingCode: order.codigo_rastreamento || undefined },
        },
      });
      if (result.error || !result.data?.success) throw new Error();
    } catch {
      toast.warning("Entrega registrada. Não foi possível confirmar o aviso por e-mail.");
    }
  };

  const updateTracking = async () => {
    if (!detailOrder || !editingCode) return;
    const change = supabase.from("pedidos").update({ codigo_rastreamento: editingCode.value.trim() })
      .eq("id", detailOrder.id);
    const checked = editingCode.initial == null ? change.is("codigo_rastreamento", null)
      : change.eq("codigo_rastreamento", editingCode.initial);
    const { data, error } = await checked.select("id").single();
    if (error || !data) {
      toast.error("Rastreamento não confirmado. Confira o código atual antes de tentar novamente.");
      refresh();
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["admin-pedidos"] });
    setEditingCode(current => current === editingCode ? null : current);
    toast.success("Rastreamento salvo");
  };

  const confirmarEnvio = async () => {
    if (!shipOrder || shipping) return;
    if (!transportadora.trim() || !codigoRastreio.trim()) {
      toast.error("Informe transportadora e código de rastreio");
      return;
    }
    const trackingLink = safeTrackingUrl(urlRastreio);
    if (urlRastreio.trim() && !trackingLink) {
      toast.error("Confira o link da transportadora. Use um endereço https:// completo ou deixe o campo vazio.");
      return;
    }
    setShipping(true);
    try {
      const { data, error } = await supabase.functions.invoke("order-ship", {
        body: {
          pedidoId: shipOrder.id,
          transportadora: transportadora.trim(),
          codigoRastreio: codigoRastreio.trim(),
          urlRastreio: trackingLink ?? "",
        },
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.error || "Não foi possível confirmar o envio");
      if (data.emailed) toast.success("Envio registrado e cliente avisado por e-mail");
      else toast.warning(data.email === false ? "Envio registrado. Cliente sem e-mail." : "Envio registrado. Verifique o aviso por e-mail.");
      setShipOrder(null);
      refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registrar o envio");
    } finally {
      setShipping(false);
    }
  };

  const formatOrderId = (p: Order) => p.order_number ? `#${p.order_number}` : `#${p.id.slice(0, 8)}`;

  const printOrder = (p: Order) => {
    const w = window.open("", "_blank");
    if (!w) return;
    const doc = w.document;
    doc.title = "Pedido " + formatOrderId(p);
    const text = (tag: "h2" | "p", value: string) => {
      const node = doc.createElement(tag);
      node.textContent = value;
      doc.body.append(node);
    };
    text("h2", doc.title);
    text("p", new Date(p.created_at).toLocaleString("pt-BR", { timeZone: storeZone }) + " · " + STATUS_SHORT[p.status]);
    const table = doc.createElement("table");
    table.style.cssText = "width:100%;text-align:left;font-family:sans-serif";
    const row = (cells: string[]) => {
      const tr = table.insertRow();
      for (const value of cells) tr.insertCell().textContent = value;
    };
    row(["Produto e moagem", "Qtd", "Subtotal"]);
    for (const item of p.itens_pedido) row([itemTitle(item), String(item.quantidade), formatBRL(item.subtotal)]);
    doc.body.append(table);
    text("p", "Total " + formatBRL(p.total));
    w.print();
  };

  const exportCSV = () => {
    const rows = filtered.map((p) => ({
      pedido: formatOrderId(p), data: new Date(p.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone }),
      status: p.status, subtotal: p.subtotal, total: p.total, email: p.email_visitante || "Logado",
    }));
    const headers = Object.keys(rows[0] || {}).join(",");
    const csv = [headers, ...rows.map((r) => Object.values(r).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `pedidos_${storeDay(new Date())}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("CSV exportado!");
  };

  if (isLoading) return <p role="status">Carregando pedidos…</p>;
  if (isError) return <p role="alert">Falha ao carregar pedidos. <Button onClick={() => refetch()}>Tentar novamente</Button></p>;

  const fmt = formatBRL;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl flex items-center gap-2">
          Pedidos <Bell className="w-4 h-4 text-gold animate-pulse" />
        </h1>
        <Button variant="outline" size="sm" className="gap-1.5 font-body text-xs" onClick={exportCSV}>
          <Download className="w-3.5 h-3.5" /> Exportar CSV
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <Card className="col-span-2 sm:col-span-1"><CardContent className="flex items-center justify-between sm:block pt-3 pb-3 px-4"><p className="font-body text-xs text-muted-foreground">Pedidos filtrados</p><p className="font-display text-lg flex items-center gap-1"><ShoppingCart className="w-3.5 h-3.5 text-accent" /> {filtered.length}</p></CardContent></Card>
        <Card><CardContent className="pt-4 pb-3 px-4"><p className="font-body text-xs text-muted-foreground">Receita de vendas ({sales})</p><p className="font-display text-lg flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-green-600" /> {fmt(summaryRevenue)}</p></CardContent></Card>
        <Card><CardContent className="pt-4 pb-3 px-4"><p className="font-body text-xs text-muted-foreground">Ticket por venda</p><p className="font-display text-lg flex items-center gap-1"><Award className="w-3.5 h-3.5 text-blue-600" /> {fmt(summaryTicket)}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input aria-label="Buscar pedido" placeholder="Buscar nº, código, nome ou e-mail…" className="pl-9 font-body text-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger aria-label="Filtrar por status" className="w-full sm:w-40 font-body text-sm"><SelectValue placeholder="Filtrar status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" aria-label="Data inicial" max={dateTo || undefined} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-11 min-w-0 w-[calc(50%-0.25rem)] sm:w-36 font-body text-xs" placeholder="De" />
        <Input type="date" aria-label="Data final" min={dateFrom || undefined} value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-11 min-w-0 w-[calc(50%-0.25rem)] sm:w-36 font-body text-xs" placeholder="Até" />
      </div>

      <div className="border border-border rounded-lg overflow-x-auto bg-card">
        <table className="w-full max-md:block">
          <thead className="max-md:sr-only">
            <tr className="border-b border-border bg-muted/50">
              {["Pedido", "Data", "Total", "Status", "Ações"].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-body text-xs font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:block">
            {paginated.map((p) => (
              <tr key={p.id} className="max-md:grid max-md:grid-cols-[1fr_auto] max-md:items-center max-md:gap-y-1 max-md:p-3 max-md:[&>td]:p-0 border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 text-sm font-mono text-gold-ink">{formatOrderId(p)}</td>
                <td className="px-4 py-3 font-body text-sm max-md:text-right">{new Date(p.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone })}</td>
                <td className="px-4 py-3 font-body text-sm font-medium max-md:col-span-2">{fmt(p.total)}</td>
                <td className="px-4 py-3">
                  <Select value={p.status} onValueChange={(v) => updateStatus(p, v as StatusPedido)}>
                    <SelectTrigger aria-label={`Status do pedido ${formatOrderId(p)}`} className="h-10 w-36">
                      <Badge className={`${STATUS_COLORS[p.status as StatusPedido]} font-body text-[10px]`}>{STATUS_SHORT[p.status as StatusPedido] ?? p.status}</Badge>
                    </SelectTrigger>
                    <SelectContent>{STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{STATUS_SHORT[s]}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" aria-label={`Ver pedido ${formatOrderId(p)}`} className="h-11 w-11" onClick={() => { setNote({ value: "" }); setEditingCode(null); setDetailId(p.id); }}><Eye className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" aria-label={`Imprimir pedido ${formatOrderId(p)}`} className="h-11 w-11" onClick={() => printOrder(p)} title="Imprimir"><Printer className="w-3.5 h-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center py-8 font-body text-sm text-muted-foreground">Nenhum pedido encontrado</p>}
        <div className="px-4 pb-3">
          <AdminPagination page={page} totalPages={totalPages} total={total} onPrev={prev} onNext={next} onGoTo={goTo} />
        </div>
      </div>

      <Dialog open={!!detailOrder} onOpenChange={() => setDetailId(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display">Pedido {detailOrder && formatOrderId(detailOrder)}</DialogTitle></DialogHeader>
          {detailOrder && (
            <div className="space-y-4 font-body text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-muted-foreground">Data</p><p>{new Date(detailOrder.created_at).toLocaleString("pt-BR", { timeZone: storeZone })}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><Badge className={STATUS_COLORS[detailOrder.status as StatusPedido]}>{STATUS_SHORT[detailOrder.status as StatusPedido] ?? detailOrder.status}</Badge></div>
                <div><p className="text-xs text-muted-foreground">Subtotal</p><p>{fmt(detailOrder.subtotal)}</p></div>
                <div><p className="text-xs text-muted-foreground">Total</p><p className="font-semibold">{fmt(detailOrder.total)}</p></div>
                {detailOrder.metodo_pagamento && <div><p className="text-xs text-muted-foreground">Pagamento</p><p className="capitalize">{detailOrder.metodo_pagamento}</p></div>}
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2">Itens</p>
                <div className="space-y-1">
                  {(detailOrder.itens_pedido || []).map((item) => (
                    <div key={item.id} className="flex justify-between"><span>{itemTitle(item)} × {item.quantidade}</span><span>{fmt(item.subtotal)}</span></div>
                  ))}
                </div>
              </div>

              {/* Status History Timeline */}
              {historyError && <p role="alert">Não foi possível carregar o histórico.</p>}
              {statusHistory.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Clock className="w-3 h-3" /> Histórico de status</p>
                  <div className="space-y-2 border-l-2 border-gold/20 pl-4 ml-1">
                    {statusHistory.map((h) => (
                      <div key={h.id} className="relative">
                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-gold border-2 border-background" />
                        <p className="text-xs font-medium capitalize">{h.status_novo}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(h.created_at).toLocaleString("pt-BR", { timeZone: storeZone })}
                          {h.status_anterior && <span> · de {h.status_anterior}</span>}
                        </p>
                        {h.observacao && <p className="text-[10px] text-gold italic mt-0.5">{h.observacao}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detailOrder.endereco_entrega && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="font-medium">Endereço</p>
                    {label && <Button variant="outline" size="sm" onClick={copyAddress}>Copiar endereço</Button>}
                  </div>
                  <AddressDisplay endereco={detailOrder.endereco_entrega} />
                </div>
              )}

              <div>
                <Label htmlFor="tracking-input" className="text-xs">Código de rastreamento</Label>
                <div className="flex gap-2 mt-1">
                  <Input id="tracking-input" className="text-sm" placeholder="Ex. BR123456789"
                    value={editingCode?.value ?? detailOrder.codigo_rastreamento ?? ""}
                    onChange={event => setEditingCode({
                      initial: editingCode ? editingCode.initial : detailOrder.codigo_rastreamento,
                      value: event.target.value,
                    })} />
                  <Button size="sm" className="gap-1 font-body text-xs shrink-0"
                    disabled={!editingCode || editingCode.initial !== detailOrder.codigo_rastreamento}
                    onClick={updateTracking}><Package className="w-3 h-3" /> Salvar</Button>
                </div>
                {editingCode && editingCode.initial !== detailOrder.codigo_rastreamento && (
                  <p role="alert">O código mudou em outra sessão. <Button variant="link" onClick={() => setEditingCode(null)}>Ver código atual</Button></p>
                )}
              </div>

              {/* Internal note */}
              <div>
                <Label htmlFor="internal-note" className="text-xs">Nota interna</Label>
                <Textarea id="internal-note" value={nota} onChange={(e) => setNote({ value: e.target.value })} rows={2} placeholder="Adicionar observação interna…" className="text-sm mt-1" />
                <Button size="sm" variant="outline" className="mt-2 font-body text-xs" disabled={!nota.trim()} onClick={async () => {
                  const { error } = await supabase.from("order_status_history").insert({
                    pedido_id: detailOrder.id,
                    status_anterior: detailOrder.status,
                    status_novo: detailOrder.status,
                    observacao: nota.trim(),
                  });
                  if (error) { toast.error("Não foi possível salvar a nota."); return; }
                  toast.success("Nota adicionada");
                  setNote(current => current === note ? { value: "" } : current);
                  void queryClient.invalidateQueries({ queryKey: ["admin-order-history", detailOrder.id] });
                }}>Adicionar nota</Button>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="font-body text-xs" onClick={() => printOrder(detailOrder)}>
                  <Printer className="w-3 h-3 mr-1" /> Imprimir
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Registrar envio com rastreio obrigatório */}
      <Dialog open={!!shipOrder} onOpenChange={(o) => !o && setShipOrder(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Truck className="w-4 h-4 text-gold" /> Registrar envio {shipOrder && formatOrderId(shipOrder)}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="carrier" className="text-xs">Transportadora *</Label>
              <Input id="carrier" className="text-sm" value={transportadora} onChange={(e) => setTransportadora(e.target.value)} placeholder="Correios, Jadlog…" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shipping-code" className="text-xs">Código de rastreio *</Label>
              <Input id="shipping-code" className="text-sm" value={codigoRastreio} onChange={(e) => setCodigoRastreio(e.target.value)} placeholder="AA123456789BR" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tracking-url" className="text-xs">Link de rastreio</Label>
              <Input id="tracking-url" className="text-sm" value={urlRastreio} onChange={(e) => setUrlRastreio(e.target.value)} placeholder="https://…" />
            </div>
            <p className="font-body text-xs text-muted-foreground">
              O pedido vira “Enviado” e o cliente recebe o e-mail com o rastreio assim que você confirmar.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="rounded-full font-body text-xs" onClick={() => setShipOrder(null)} disabled={shipping}>Cancelar</Button>
            <Button className="rounded-full bg-gold text-primary-foreground hover:bg-gold-dark font-body text-xs" onClick={confirmarEnvio} disabled={shipping}>
              {shipping ? "Enviando…" : "Confirmar envio"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPedidos;
