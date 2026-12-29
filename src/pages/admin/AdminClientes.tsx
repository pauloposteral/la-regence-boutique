import type { Tables } from "@/integrations/supabase/types";
import { readReport, salesSummary, storeDay, storeZone } from "@/lib/adminOrders";
import { formatBRL } from "@/lib/money";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Eye, Search, Download, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination } from "@/hooks/usePagination";
import AdminPagination from "@/components/admin/AdminPagination";
import { toast } from "sonner";

const STATUS_COLORS: Record<string, string> = {
  pendente: "bg-yellow-100 text-yellow-700", confirmado: "bg-blue-100 text-blue-700",
  preparando: "bg-orange-100 text-orange-700", enviado: "bg-purple-100 text-purple-700",
  entregue: "bg-green-100 text-green-700", cancelado: "bg-red-100 text-red-700",
};

const AdminClientes = () => {
  const [search, setSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState<Tables<"profiles"> | null>(null);
  const [filterType, setFilterType] = useState<string>("all");

  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-clientes"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: allPedidos = [], isLoading: loadingOrders, isError: ordersError, refetch: retryOrders } = useQuery({
    queryKey: ["admin-all-pedidos-clientes"],
    queryFn: () => readReport((from, to) => supabase.from("pedidos")
      .select("id, user_id, total, status, created_at, email_visitante, order_number", { count: "exact" })
      .order("created_at", { ascending: false }).order("id").range(from, to)),
  });

  const { data: allPoints = [] } = useQuery({
    queryKey: ["admin-all-points"],
    queryFn: async () => {
      const { data } = await supabase.from("pontos_fidelidade").select("user_id, pontos");
      return data || [];
    },
  });

  const getPoints = (userId: string) => {
    return allPoints.filter((p) => p.user_id === userId).reduce((a: number, p) => a + p.pontos, 0);
  };

  const orderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { user_id } of allPedidos) {
      if (user_id) counts.set(user_id, (counts.get(user_id) ?? 0) + 1);
    }
    return counts;
  }, [allPedidos]);

  const filtered = useMemo(() => {
    let result = profiles.filter((p) =>
      (p.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.cpf || "").includes(search) ||
      (p.phone || "").includes(search)
    );
    if (filterType === "with_orders") result = result.filter((p) => (orderCounts.get(p.user_id) ?? 0) > 0);
    if (filterType === "without_orders") result = result.filter((p) => (orderCounts.get(p.user_id) ?? 0) === 0);
    return result;
  }, [profiles, search, filterType, orderCounts]);

  const { page, totalPages, paginated, next, prev, goTo, total } = usePagination(filtered, 20);

  const clientOrders = selectedClient
    ? allPedidos.filter((p) => p.user_id === selectedClient.user_id)
    : [];

  const clientTotal = salesSummary(clientOrders).revenue;
  const clientPoints = selectedClient ? getPoints(selectedClient.user_id) : 0;

  if (loadingOrders) return <p role="status">Carregando pedidos…</p>;
  if (ordersError) return <p role="alert">Falha ao consultar pedidos. <Button onClick={() => retryOrders()}>Tentar novamente</Button></p>;

  const exportCSV = () => {
    const rows = filtered.map((p) => ({
      nome: p.full_name || "—",
      telefone: p.phone || "—",
      cpf: p.cpf || "—",
      pedidos: (orderCounts.get(p.user_id) ?? 0),
      pontos: getPoints(p.user_id),
      cadastro: new Date(p.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone }),
    }));
    const headers = Object.keys(rows[0] || {}).join(",");
    const csv = [headers, ...rows.map((r) => Object.values(r).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `clientes_${storeDay(new Date())}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("CSV exportado!");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl">Clientes</h1>
          <span className="font-body text-xs text-muted-foreground">({profiles.length})</span>
        </div>
        <Button variant="outline" size="sm" className="gap-1.5 font-body text-xs" onClick={exportCSV}>
          <Download className="w-3.5 h-3.5" /> Exportar CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome, CPF, telefone…" className="pl-9 font-body text-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44 font-body text-sm"><SelectValue placeholder="Filtrar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="with_orders">Com pedidos</SelectItem>
            <SelectItem value="without_orders">Sem pedidos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border rounded-lg overflow-x-auto bg-card">
        <table className="w-full">
          <thead><tr className="border-b border-border bg-muted/50">
            {["Nome", "Telefone", "CPF", "Pedidos", "Pontos", "Cadastro", ""].map((h) => (
              <th key={h} className="text-left px-4 py-3 font-body text-xs font-medium text-muted-foreground">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {paginated.map((p) => {
              const orders = (orderCounts.get(p.user_id) ?? 0);
              const points = getPoints(p.user_id);
              return (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-body text-sm font-medium">{p.full_name || "—"}</td>
                  <td className="px-4 py-3 font-body text-sm">{p.phone || "—"}</td>
                  <td className="px-4 py-3 font-body text-sm">{p.cpf || "—"}</td>
                  <td className="px-4 py-3 font-body text-sm">{orders}</td>
                  <td className="px-4 py-3">
                    {points > 0 ? (
                      <div className="flex items-center gap-1 font-body text-sm text-gold">
                        <Star className="w-3 h-3 fill-gold" /> {points}
                      </div>
                    ) : <span className="font-body text-sm text-muted-foreground">0</span>}
                  </td>
                  <td className="px-4 py-3 font-body text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone })}</td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="icon" aria-label={`Ver cliente ${p.full_name || ""}`} className="h-11 w-11" onClick={() => setSelectedClient(p)}><Eye className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center py-8 font-body text-sm text-muted-foreground">Nenhum cliente</p>}
        <div className="px-4 pb-3">
          <AdminPagination page={page} totalPages={totalPages} total={total} onPrev={prev} onNext={next} onGoTo={goTo} />
        </div>
      </div>

      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="font-display">{selectedClient?.full_name || "Cliente"}</DialogTitle></DialogHeader>
          {selectedClient && (
            <div className="space-y-4 font-body text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-muted-foreground">Telefone</p><p>{selectedClient.phone || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">CPF</p><p>{selectedClient.cpf || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Total de pedidos</p><p className="font-semibold">{clientOrders.length}</p></div>
                <div><p className="text-xs text-muted-foreground">Total gasto</p><p className="font-semibold text-gold">{formatBRL(clientTotal)}</p></div>
                <div><p className="text-xs text-muted-foreground">Pontos de fidelidade</p><p className="font-semibold text-gold flex items-center gap-1"><Star className="w-3 h-3 fill-gold" /> {clientPoints}</p></div>
              </div>
              {clientOrders.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Histórico de pedidos</p>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {clientOrders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between bg-muted/30 rounded px-3 py-2">
                        <div>
                          <span className="font-mono text-xs">{o.order_number ? `#${o.order_number}` : `#${o.id.slice(0, 8)}`}</span>
                          <span className="text-xs text-muted-foreground ml-2">{new Date(o.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={`${STATUS_COLORS[o.status] || ""} text-[10px] capitalize`}>{o.status}</Badge>
                          <span className="font-medium text-xs">{formatBRL(o.total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminClientes;
