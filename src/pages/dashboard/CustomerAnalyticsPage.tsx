import { useState, useMemo } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Users, Crown, Heart, Star, AlertTriangle, Ghost, Search, Download, TrendingUp } from "lucide-react";
import { formatCurrency, formatPhone } from "@/shared/lib/formatters";
import { exportToCSV } from "@/shared/lib/csvExport";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie,
} from "recharts";

interface RFMCustomer {
  customer_phone: string;
  customer_name: string;
  total_orders: number;
  total_spent: number;
  last_order_at: string;
  days_since_last_order: number;
  avg_ticket: number;
  rfm_segment: string;
}

interface RFMSummary {
  segment: string;
  customer_count: number;
  total_revenue: number;
  avg_ticket: number;
}

const SEGMENT_CONFIG: Record<string, { label: string; color: string; icon: typeof Crown; description: string }> = {
  champion: { label: "Campeões", color: "#22c55e", icon: Crown, description: "Compram sempre, alto valor" },
  loyal: { label: "Fiéis", color: "#3b82f6", icon: Heart, description: "Compram frequentemente" },
  new: { label: "Novos", color: "#8b5cf6", icon: Star, description: "Compraram recentemente" },
  potential: { label: "Potenciais", color: "#06b6d4", icon: TrendingUp, description: "Frequência crescente" },
  at_risk: { label: "Em Risco", color: "#f59e0b", icon: AlertTriangle, description: "Não compram há um tempo" },
  lost_high_value: { label: "Perdidos (Alto Valor)", color: "#ef4444", icon: Ghost, description: "Gastaram muito, mas sumiram" },
  hibernating: { label: "Hibernando", color: "#6b7280", icon: Ghost, description: "Baixa atividade geral" },
  need_attention: { label: "Precisam de Atenção", color: "#f97316", icon: AlertTriangle, description: "Engajamento irregular" },
};

export default function CustomerAnalyticsPage() {
  const { profile } = useAuth();
  const storeId = profile?.store_id;
  const [search, setSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<string>("all");

  const { data: rfmData = [], isLoading } = useQuery({
    queryKey: ["customer-rfm", storeId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_customer_rfm", { p_store_id: storeId! });
      if (error) throw error;
      return (data ?? []) as RFMCustomer[];
    },
    enabled: !!storeId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: rfmSummary = [] } = useQuery({
    queryKey: ["rfm-summary", storeId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_rfm_summary", { p_store_id: storeId! });
      if (error) throw error;
      return (data ?? []) as RFMSummary[];
    },
    enabled: !!storeId,
    staleTime: 5 * 60 * 1000,
  });

  const filteredCustomers = useMemo(() => {
    let result = rfmData;
    if (segmentFilter !== "all") result = result.filter(c => c.rfm_segment === segmentFilter);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(c => c.customer_name.toLowerCase().includes(q) || c.customer_phone.includes(q));
    }
    return result;
  }, [rfmData, segmentFilter, search]);

  const topMetrics = useMemo(() => {
    if (!rfmData.length) return { total: 0, champions: 0, atRisk: 0, avgLifetimeValue: 0 };
    const champions = rfmData.filter(c => c.rfm_segment === "champion").length;
    const atRisk = rfmData.filter(c => ["at_risk", "lost_high_value"].includes(c.rfm_segment)).length;
    const avgLifetimeValue = rfmData.reduce((s, c) => s + c.total_spent, 0) / rfmData.length;
    return { total: rfmData.length, champions, atRisk, avgLifetimeValue };
  }, [rfmData]);

  const chartData = useMemo(() => {
    return rfmSummary.map(s => ({
      name: SEGMENT_CONFIG[s.segment]?.label || s.segment,
      value: s.customer_count,
      revenue: s.total_revenue,
      color: SEGMENT_CONFIG[s.segment]?.color || "#6b7280",
    }));
  }, [rfmSummary]);

  const handleExport = () => {
    exportToCSV(
      filteredCustomers.map(c => ({
        nome: c.customer_name,
        telefone: c.customer_phone,
        pedidos: c.total_orders,
        gasto_total: c.total_spent,
        ticket_medio: c.avg_ticket,
        ultimo_pedido: c.last_order_at ? format(new Date(c.last_order_at), "dd/MM/yyyy", { locale: ptBR }) : "-",
        dias_sem_comprar: c.days_since_last_order,
        segmento: SEGMENT_CONFIG[c.rfm_segment]?.label || c.rfm_segment,
      })),
      { filename: "clientes-rfm", headers: { nome: "Nome", telefone: "Telefone", pedidos: "Pedidos", gasto_total: "Gasto Total", ticket_medio: "Ticket Médio", ultimo_pedido: "Último Pedido", dias_sem_comprar: "Dias sem Comprar", segmento: "Segmento" } }
    );
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base font-semibold">Analytics de Clientes</h1>
          <p className="text-[11px] text-muted-foreground">Segmentação RFM — Recência, Frequência e Valor Monetário</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="h-8 text-xs gap-1.5">
          <Download className="h-3.5 w-3.5" /> Exportar CSV
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-muted-foreground">Total de Clientes</span>
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="text-lg font-bold">{topMetrics.total}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-muted-foreground">Campeões</span>
              <Crown className="h-3.5 w-3.5 text-green-500" />
            </div>
            <div className="text-lg font-bold text-green-600">{topMetrics.champions}</div>
            <p className="text-[10px] text-muted-foreground">{topMetrics.total > 0 ? ((topMetrics.champions / topMetrics.total) * 100).toFixed(0) : 0}% da base</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-muted-foreground">Em Risco</span>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <div className="text-lg font-bold text-amber-600">{topMetrics.atRisk}</div>
            <p className="text-[10px] text-muted-foreground">Precisam de ação</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-muted-foreground">LTV Médio</span>
              <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="text-lg font-bold">{formatCurrency(topMetrics.avgLifetimeValue)}</div>
            <p className="text-[10px] text-muted-foreground">Gasto médio por cliente</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Distribuição por Segmento</CardTitle>
            <CardDescription className="text-[11px]">Quantidade de clientes em cada grupo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                    <Tooltip formatter={(value: number) => [`${value} clientes`, "Quantidade"]} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">Nenhum dado disponível</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Receita por Segmento</CardTitle>
            <CardDescription className="text-[11px]">Quanto cada grupo gera de receita</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" outerRadius={90} dataKey="revenue" nameKey="name"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">Nenhum dado disponível</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Segment Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {Object.entries(SEGMENT_CONFIG).map(([key, cfg]) => {
          const count = rfmSummary.find(s => s.segment === key)?.customer_count || 0;
          const Icon = cfg.icon;
          return (
            <button key={key} onClick={() => setSegmentFilter(segmentFilter === key ? "all" : key)}
              className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors text-xs ${segmentFilter === key ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
              <div className="p-1 rounded" style={{ backgroundColor: cfg.color + "20" }}>
                <Icon className="h-3.5 w-3.5" style={{ color: cfg.color }} />
              </div>
              <div className="min-w-0">
                <div className="font-medium truncate">{cfg.label}</div>
                <div className="text-[10px] text-muted-foreground">{count} clientes</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Customer Table */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-sm">Clientes ({filteredCustomers.length})</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)}
                  className="pl-7 h-8 text-xs w-[180px]" />
              </div>
              <Select value={segmentFilter} onValueChange={setSegmentFilter}>
                <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="Segmento" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">Todos</SelectItem>
                  {Object.entries(SEGMENT_CONFIG).map(([key, cfg]) => (
                    <SelectItem key={key} value={key} className="text-xs">{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left p-2 font-medium">Cliente</th>
                  <th className="text-center p-2 font-medium">Pedidos</th>
                  <th className="text-right p-2 font-medium">Gasto Total</th>
                  <th className="text-right p-2 font-medium">Ticket Médio</th>
                  <th className="text-center p-2 font-medium hidden sm:table-cell">Último Pedido</th>
                  <th className="text-center p-2 font-medium">Segmento</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.slice(0, 100).map((c, i) => {
                  const seg = SEGMENT_CONFIG[c.rfm_segment];
                  return (
                    <tr key={i} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="p-2">
                        <div className="font-medium">{c.customer_name}</div>
                        <div className="text-[10px] text-muted-foreground">{formatPhone(c.customer_phone)}</div>
                      </td>
                      <td className="text-center p-2">{c.total_orders}</td>
                      <td className="text-right p-2 font-medium">{formatCurrency(c.total_spent)}</td>
                      <td className="text-right p-2">{formatCurrency(c.avg_ticket)}</td>
                      <td className="text-center p-2 hidden sm:table-cell">
                        {c.last_order_at ? (
                          <div>
                            <div>{format(new Date(c.last_order_at), "dd/MM/yy", { locale: ptBR })}</div>
                            <div className="text-[10px] text-muted-foreground">{c.days_since_last_order}d atrás</div>
                          </div>
                        ) : "-"}
                      </td>
                      <td className="text-center p-2">
                        <Badge variant="outline" className="text-[10px] whitespace-nowrap" style={{ borderColor: seg?.color, color: seg?.color }}>
                          {seg?.label || c.rfm_segment}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
                {filteredCustomers.length === 0 && (
                  <tr><td colSpan={6} className="text-center p-8 text-muted-foreground">Nenhum cliente encontrado</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {filteredCustomers.length > 100 && (
            <div className="p-2 text-center text-[10px] text-muted-foreground border-t">
              Exibindo 100 de {filteredCustomers.length} clientes. Use os filtros ou exporte para ver todos.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
