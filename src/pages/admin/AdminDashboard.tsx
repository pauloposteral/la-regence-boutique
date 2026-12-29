import { formatBRL } from "@/lib/money";
import { readReport, salesSummary, storePeriod, storeZone, storeDay, shiftDay, isSale } from "@/lib/adminOrders";
import { STATUS_SHORT } from "@/lib/orderStatus";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  TrendingUp, ShoppingCart, Award, Coffee, AlertTriangle, CalendarDays,
  Package, Users, Eye, Plus, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ComposedChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Line, CartesianGrid, PieChart, Pie, Cell,
} from "recharts";

const PRESETS = [
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
  { label: "90 dias", days: 90 },
];

const STATUS_COLORS: Record<string, string> = {
  pendente: "hsl(45, 80%, 50%)",
  pago: "hsl(154, 60%, 35%)",
  confirmado: "hsl(210, 70%, 55%)",
  preparando: "hsl(30, 75%, 55%)",
  enviado: "hsl(270, 55%, 55%)",
  entregue: "hsl(142, 50%, 40%)",
  cancelado: "hsl(0, 62%, 50%)",
};

const AdminDashboard = () => {
  const [days, setDays] = useState(30);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const custom = Boolean(customFrom && customTo);
  const invalid = custom && customFrom > customTo;
  const dateRange = custom && !invalid ? storePeriod(customTo, days, customFrom) : storePeriod(storeDay(new Date()), days);
  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-dashboard-stats", dateRange.from, dateRange.to],
    enabled: !invalid,
    queryFn: async () => {
      const [allOrders, allProducts, allSubs, allItems, allProfiles] = await Promise.all([
        readReport((from, to) => supabase.from("pedidos").select("id, total, status, created_at, order_number", { count: "exact" })
          .order("created_at", { ascending: false }).order("id").range(from, to)),
        readReport((from, to) => supabase.from("produtos").select("id, nome, estoque, estoque_minimo, ativo, preco", { count: "exact" })
          .order("id").range(from, to)),
        readReport((from, to) => supabase.from("assinaturas").select("id, status, preco, tipo", { count: "exact" })
          .order("id").range(from, to)),
        readReport((from, to) => supabase.from("itens_pedido").select("id, produto_id, quantidade, subtotal, pedido_id", { count: "exact" })
          .order("id").range(from, to)),
        readReport((from, to) => supabase.from("profiles").select("id, created_at", { count: "exact" })
          .order("id").range(from, to)),
      ]);
      const activeSubs = allSubs.filter((s) => s.status === "ativa");

      const inPeriod = ({ created_at }: { created_at: string }) => {
        const date = storeDay(created_at);
        return date >= dateRange.from && date <= dateRange.to;
      };
      const rangeOrders = allOrders.filter(inPeriod);
      const { revenue, average: ticketMedio } = salesSummary(rangeOrders);
      const lowStock = allProducts.filter((p) => p.ativo && p.estoque <= p.estoque_minimo).sort((a, b) => a.estoque - b.estoque).slice(0, 10);
      const activeProducts = allProducts.filter((p) => p.ativo).length;

      const newCustomers = allProfiles.filter(inPeriod).length;
      const prevOrders = allOrders.filter(o => {
        const date = storeDay(o.created_at);
        return date >= dateRange.previous && date < dateRange.from;
      });
      const prevRevenue = salesSummary(prevOrders).revenue;
      const revenueChange = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;
      const ordersChange = prevOrders.length > 0 ? ((rangeOrders.length - prevOrders.length) / prevOrders.length) * 100 : 0;

      // Pending orders count
      const pendingOrders = allOrders.filter((o) => o.status === "pendente").length;

      // Status distribution (pie chart)
      const statusCounts: Record<string, number> = {};
      rangeOrders.forEach((o) => {
        statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      });
      const pieData = Object.entries(statusCounts).map(([status, count]) => ({
        name: STATUS_SHORT[status as keyof typeof STATUS_SHORT] || status,
        value: count,
        color: STATUS_COLORS[status] || "hsl(0,0%,60%)",
      }));

      // Top 5 products
      const saleIds = new Set(rangeOrders.filter(order => isSale(order.status)).map(order => order.id));
      const rangeItems = allItems.filter(item => saleIds.has(item.pedido_id));
      const productSales: Record<string, { nome: string; qty: number; revenue: number }> = {};
      rangeItems.forEach((item) => {
        const pid = item.produto_id;
        if (!productSales[pid]) {
          const prod = allProducts.find((p) => p.id === pid);
          productSales[pid] = { nome: prod?.nome || "Desconhecido", qty: 0, revenue: 0 };
        }
        productSales[pid].qty += item.quantidade;
        productSales[pid].revenue += Number(item.subtotal);
      });
      const topProducts = Object.values(productSales).sort((a, b) => b.qty - a.qty).slice(0, 5);

      // Chart data
      const chartDays = Math.min(dateRange.length, 30);
      const chart = Array.from({ length: chartDays }, (_, i) => {
        const key = shiftDay(dateRange.to, i + 1 - chartDays);
        const dayOrders = rangeOrders.filter(order => storeDay(order.created_at) === key);
        return {
          day: key.slice(8) + "/" + key.slice(5, 7),
          pedidos: dayOrders.length,
          receita: salesSummary(dayOrders).revenue,
        };
      });

      // Last 5 orders
      const recentOrders = allOrders.slice(0, 5);

      return {
        totalOrders: allOrders.length,
        rangeOrders: rangeOrders.length,
        revenue,
        ticketMedio,
        activeProducts,
        activeSubs: activeSubs.length,
        subRevenue: activeSubs.reduce((a, s) => a + Number(s.preco), 0),
        lowStock,
        chart,
        topProducts,
        pieData,
        recentOrders,
        pendingOrders,
        newCustomers,
        revenueChange,
        ordersChange,
      };
    },
  });

  const fmt = formatBRL;

  const cards = [
    { label: "Receita no período", value: fmt(stats?.revenue || 0), icon: TrendingUp, color: "text-green-600", change: stats?.revenueChange },
    { label: "Pedidos no período", value: stats?.rangeOrders || 0, icon: ShoppingCart, color: "text-accent", change: stats?.ordersChange },
    { label: "Ticket médio", value: fmt(stats?.ticketMedio || 0), icon: Award, color: "text-blue-600" },
    { label: "Assinaturas ativas", value: stats?.activeSubs || 0, icon: Coffee, color: "text-purple-600" },
    { label: "Produtos ativos", value: stats?.activeProducts || 0, icon: Package, color: "text-gold" },
    { label: "Estoque baixo", value: stats?.lowStock?.length || 0, icon: AlertTriangle, color: "text-destructive" },
    { label: "Novos clientes", value: stats?.newCustomers || 0, icon: Users, color: "text-emerald-600" },
    { label: "Receita recorrente/mês", value: fmt(stats?.subRevenue || 0), icon: TrendingUp, color: "text-violet-600" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl">Dashboard</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {PRESETS.map((p) => (
            <Button
              key={p.days}
              variant={days === p.days && !customFrom ? "default" : "outline"}
              size="sm"
              className="font-body text-xs"
              onClick={() => { setDays(p.days); setCustomFrom(""); setCustomTo(""); }}
            >
              {p.label}
            </Button>
          ))}
          <div className="flex flex-wrap items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
            <Input type="date" aria-label="Data inicial" max={customTo || undefined} value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-8 w-32 font-body text-xs" />
            <span className="text-xs text-muted-foreground">a</span>
            <Input type="date" aria-label="Data final" min={customFrom || undefined} value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-8 w-32 font-body text-xs" />
          </div>
        </div>
      </div>

      {invalid ? <p role="alert">A data inicial deve vir antes ou no mesmo dia da data final.</p>
        : isError ? <p role="alert">Falha ao carregar os indicadores. <Button onClick={() => refetch()}>Tentar novamente</Button></p>
        : isLoading ? <p role="status">Carregando indicadores…</p>
        : <>
      <p className="font-body text-sm text-muted-foreground">Datas de Brasília. Receita e ticket consideram pedidos confirmados, pagos ou em atendimento até a entrega. Pendentes, cancelados e reembolsados ficam fora desses valores.</p>
      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" className="gap-1.5 font-body text-xs">
          <Link to="/admin/produtos"><Plus className="w-3.5 h-3.5" /> Novo Produto</Link>
        </Button>
        <Button asChild variant="outline" size="sm" className="gap-1.5 font-body text-xs">
          <Link to="/admin/pedidos"><Eye className="w-3.5 h-3.5" /> Pedidos Pendentes ({stats?.pendingOrders || 0})</Link>
        </Button>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <Card key={i}>
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between mb-2">
                <p className="font-body text-[11px] text-muted-foreground">{c.label}</p>
                <c.icon className={`w-4 h-4 ${c.color}`} />
              </div>
              <p className="font-display text-xl">{c.value}</p>
              {c.change !== undefined && c.change !== 0 && (
                <div className={`flex items-center gap-1 mt-1 text-[10px] font-body font-medium ${c.change > 0 ? "text-green-600" : "text-destructive"}`}>
                  {c.change > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {Math.abs(c.change).toFixed(1)}% vs período anterior
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="font-display text-base">Receita & Pedidos{dateRange.length > 30 && " · últimos 30 dias do período"}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={stats?.chart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(35, 20%, 90%)" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number, name: string) => name === "Receita" ? fmt(v) : v} />
                <Bar yAxisId="left" dataKey="pedidos" fill="hsl(38, 42%, 58%)" radius={[4, 4, 0, 0]} opacity={0.7} name="Pedidos" />
                <Line yAxisId="right" type="monotone" dataKey="receita" stroke="hsl(25, 45%, 22%)" strokeWidth={2} dot={{ r: 2 }} name="Receita" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="font-display text-base">Status dos Pedidos</CardTitle></CardHeader>
          <CardContent>
            {(stats?.pieData?.length ?? 0) > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={stats?.pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={40}
                    paddingAngle={2}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {stats?.pieData?.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[240px] flex items-center justify-center text-sm text-muted-foreground font-body">Sem pedidos no período</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Top 5 Products */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-accent" /> Top 5 Mais Vendidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(stats?.topProducts?.length ?? 0) > 0 ? (
              <div className="space-y-3">
                {stats!.topProducts.map((p, i) => (
                  <div key={i} className="flex items-center justify-between font-body text-sm">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-xs font-semibold text-accent">{i + 1}</span>
                      <span className="truncate max-w-[180px]">{p.nome}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{p.qty} un.</span>
                      <span className="font-medium text-foreground">{fmt(p.revenue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground font-body py-6 text-center">Sem vendas no período</p>
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-base flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-accent" /> Últimos Pedidos
              </CardTitle>
              <Button asChild variant="ghost" size="sm" className="font-body text-xs">
                <Link to="/admin/pedidos">Ver todos</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(stats?.recentOrders || []).map((o) => (
                <div key={o.id} className="flex items-center justify-between font-body text-sm bg-muted/30 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-gold">
                      {o.order_number ? `#${o.order_number}` : `#${o.id.slice(0, 8)}`}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleDateString("pt-BR", { timeZone: storeZone })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] capitalize font-body">{o.status}</Badge>
                    <span className="font-medium text-xs">{fmt(o.total)}</span>
                  </div>
                </div>
              ))}
              {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                <p className="text-sm text-muted-foreground font-body py-6 text-center">Nenhum pedido</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Report */}
      {(stats?.lowStock?.length ?? 0) > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive" /> Relatório de Estoque Baixo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats!.lowStock.map((p) => {
                const pct = p.estoque_minimo > 0 ? Math.min(100, (p.estoque / p.estoque_minimo) * 100) : 0;
                const color = pct <= 25 ? "bg-destructive" : pct <= 60 ? "bg-yellow-500" : "bg-green-500";
                return (
                  <div key={p.id} className="flex items-center gap-4">
                    <span className="font-body text-sm w-48 truncate">{p.nome}</span>
                    <div className="flex-1">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <span className="font-body text-xs text-muted-foreground w-16 text-right">{p.estoque} / {p.estoque_minimo}</span>
                    <Badge variant={pct <= 25 ? "destructive" : "secondary"} className="font-body text-[10px]">
                      {pct <= 25 ? "Crítico" : pct <= 60 ? "Baixo" : "OK"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
      </>}
    </div>
  );
};

export default AdminDashboard;
