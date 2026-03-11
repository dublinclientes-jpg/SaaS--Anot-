// Dashboard Home - Anotô SaaS - Simplified (KPIs + Recent Orders + Top Products)
import { useState } from "react";
import { useOutletContext, Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { 
  ShoppingBag, Package,
  ExternalLink, Copy,
  BarChart3, ArrowUpRight, TrendingUp,
} from "lucide-react";
import TrialExpiringAlert from "@/components/admin/TrialExpiringAlert";
import { TrialInfoModal } from "@/components/admin/TrialInfoModal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import TopProductsChart from "@/components/admin/charts/TopProductsChart";
import { cn } from "@/shared/lib/utils";
import type { DashboardContext } from "@/types";

interface DashboardStats {
  todayOrders: number;
  todayRevenue: number;
  totalProducts: number;
  pendingOrders: number;
  yesterdayOrders: number;
  yesterdayRevenue: number;
}

interface RecentOrder {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  status: string;
  created_at: string;
}

interface ProductStats {
  name: string;
  quantity: number;
  revenue: number;
}

// ============================================
// Data fetching (pure, testable)
// ============================================

async function fetchDashboardStats(storeId: string): Promise<{
  stats: DashboardStats;
  recentOrders: RecentOrder[];
  topProducts: ProductStats[];
}> {
  // 3 RPCs in parallel instead of 6 separate queries
  const [statsResult, recentResult, topResult] = await Promise.all([
    supabase.rpc("get_dashboard_stats", { p_store_id: storeId }),
    supabase.rpc("get_recent_orders", { p_store_id: storeId, p_limit: 5 }),
    supabase.rpc("get_top_products", { p_store_id: storeId, p_days: 30, p_limit: 5 }),
  ]);

  const s = (statsResult.data || {}) as Record<string, any>;

  return {
    stats: {
      todayOrders: s.today_orders || 0,
      todayRevenue: s.today_revenue || 0,
      totalProducts: s.total_products || 0,
      pendingOrders: s.pending_orders || 0,
      yesterdayOrders: s.yesterday_orders || 0,
      yesterdayRevenue: s.yesterday_revenue || 0,
    },
    recentOrders: (recentResult.data || []) as RecentOrder[],
    topProducts: ((topResult.data || []) as any[]).map((p: any) => ({
      name: p.product_name,
      quantity: Number(p.total_quantity),
      revenue: Number(p.total_revenue),
    })),
  };
}

// ============================================
// Component
// ============================================

export default function DashboardHome() {
  const { store, subscription } = useOutletContext<DashboardContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [trialModalOpen, setTrialModalOpen] = useState(false);

  const { data: dashData, isLoading: loading } = useQuery({
    queryKey: ["dashboard-stats", store?.id],
    queryFn: () => fetchDashboardStats(store.id),
    enabled: !!store?.id,
    refetchInterval: 60_000,
  });

  const stats = dashData?.stats ?? {
    todayOrders: 0, todayRevenue: 0, totalProducts: 0,
    pendingOrders: 0, yesterdayOrders: 0, yesterdayRevenue: 0,
  };
  const recentOrders = dashData?.recentOrders ?? [];
  const topProducts = dashData?.topProducts ?? [];

  // Real-time: invalidate on order changes
  useEffect(() => {
    if (!store?.id) return;
    const channel = supabase
      .channel("dashboard-orders-rq")
      .on("postgres_changes", {
        event: "*", schema: "public", table: "orders",
        filter: `store_id=eq.${store.id}`
      }, () => {
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats", store.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [store?.id, queryClient]);

  const copyStoreLink = () => {
    const url = `${window.location.origin}/cardapio/${store?.slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado!");
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Pendente", confirmed: "Confirmado", preparing: "Preparando",
      ready: "Pronto", delivering: "Em entrega", completed: "Concluído", canceled: "Cancelado"
    };
    return labels[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      confirmed: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      preparing: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      ready: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      delivering: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      completed: "bg-muted text-muted-foreground",
      canceled: "bg-destructive/10 text-destructive"
    };
    return colors[status] || "bg-muted text-muted-foreground";
  };

  const trialDaysLeft = subscription?.trial_ends_at 
    ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const getVariation = (today: number, yesterday: number) => {
    if (yesterday === 0) return today > 0 ? 100 : 0;
    return Math.round(((today - yesterday) / yesterday) * 100);
  };

  const ordersVariation = getVariation(stats.todayOrders, stats.yesterdayOrders);
  const revenueVariation = getVariation(stats.todayRevenue, stats.yesterdayRevenue);

  return (
    <div className="space-y-3 md:space-y-4">
      {/* Trial Info Modal */}
      <TrialInfoModal
        open={trialModalOpen}
        onOpenChange={setTrialModalOpen}
        trialEndsAt={subscription?.trial_ends_at}
        createdAt={subscription?.created_at}
        onGoToSubscription={() => navigate("/dashboard/subscription")}
      />

      {/* Trial Expiring Alert */}
      {subscription?.status === "trial" && trialDaysLeft <= 3 && trialDaysLeft >= 0 && (
        <TrialExpiringAlert daysRemaining={trialDaysLeft} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <div>
          <p className="text-[10px] md:text-[11px] text-muted-foreground">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        
        <div className="flex items-center gap-1">
          {subscription?.status === "trial" && trialDaysLeft > 0 && (
            <button 
              onClick={() => setTrialModalOpen(true)}
              className="px-1.5 py-0.5 bg-amber-200 hover:bg-amber-300 rounded-md transition-colors cursor-pointer"
            >
              <span className="text-[9px] text-black font-medium">
                {trialDaysLeft}d trial
              </span>
            </button>
          )}
          <Button variant="outline" size="sm" onClick={copyStoreLink} className="h-6 text-[9px] px-1.5 bg-muted border-border hover:bg-muted/80">
            <Copy className="w-2.5 h-2.5 mr-0.5" />
            <span className="hidden sm:inline">Copiar link</span>
            <span className="sm:hidden">Link</span>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-6 text-[9px] px-1.5 bg-muted border-border hover:bg-muted/80">
            <a href={`/cardapio/${store?.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-2.5 h-2.5 mr-0.5" />
              <span className="hidden sm:inline">Ver cardápio</span>
              <span className="sm:hidden">Ver</span>
            </a>
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 md:gap-2">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30">
            <CardContent className="p-2 md:p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[8px] md:text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Pedidos</p>
                  <p className="text-base md:text-lg font-semibold mt-0.5 dark:text-[#4ade80] dark:drop-shadow-[0_0_6px_rgba(74,222,128,0.4)]">{stats.todayOrders}</p>
                </div>
                {ordersVariation > 0 && (
                  <div className="flex items-center gap-0.5 text-[8px] font-medium px-1 py-0.5 rounded text-emerald-600 bg-emerald-500/10 dark:text-[#4ade80] dark:bg-[#4ade80]/10">
                    <ArrowUpRight className="w-2 h-2" />
                    {ordersVariation}%
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
          <Card className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30">
            <CardContent className="p-2 md:p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[8px] md:text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Faturamento</p>
                  <p className="text-base md:text-lg font-semibold mt-0.5 dark:text-[#4ade80] dark:drop-shadow-[0_0_6px_rgba(74,222,128,0.4)]">
                    R$ {stats.todayRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </p>
                </div>
                {revenueVariation > 0 && (
                  <div className="flex items-center gap-0.5 text-[8px] font-medium px-1 py-0.5 rounded text-emerald-600 bg-emerald-500/10 dark:text-[#4ade80] dark:bg-[#4ade80]/10">
                    <ArrowUpRight className="w-2 h-2" />
                    {revenueVariation}%
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
          <Card className="bg-muted/30 border border-border dark:bg-white/[0.03] dark:border-white/[0.15]">
            <CardContent className="p-2 md:p-3">
              <div>
                <p className="text-[8px] md:text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Produtos</p>
                <p className="text-base md:text-lg font-semibold mt-0.5 text-foreground">{stats.totalProducts}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }}>
          <Card className={cn(
            "bg-muted/30 border border-border dark:bg-white/[0.03] dark:border-white/[0.15]",
            stats.pendingOrders > 0 && "border-amber-500 bg-amber-500/5 dark:border-amber-500/30"
          )}>
            <CardContent className="p-2 md:p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[8px] md:text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Pendentes</p>
                  <p className="text-base md:text-lg font-semibold mt-0.5 dark:text-white">{stats.pendingOrders}</p>
                </div>
                {stats.pendingOrders > 0 && (
                  <Button asChild size="sm" variant="ghost" className="h-5 text-[8px] px-1">
                    <Link to="/dashboard/orders">Ver</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Two Column: Recent Orders + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Recent Orders */}
        <Card className="lg:col-span-2 bg-muted/30 border border-border dark:bg-white/[0.03] dark:border-white/[0.15]">
          <CardHeader className="pb-1 pt-3 px-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium dark:text-white">Últimos Pedidos</CardTitle>
              <Button asChild variant="ghost" size="sm" className="h-5 text-[10px] px-1.5">
                <Link to="/dashboard/orders">Ver todos</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 px-3 pb-3">
            {recentOrders.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <ShoppingBag className="w-6 h-6 mx-auto mb-1 opacity-30" />
                <p className="text-[11px]">Nenhum pedido</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-2 rounded-md bg-muted/30 hover:bg-muted/50 transition-colors dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-md bg-amber-400 flex items-center justify-center flex-shrink-0">
                        <span className="text-black font-semibold text-[10px]">#{order.order_number}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[11px] truncate dark:text-white">{order.customer_name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(order.created_at), "HH:mm", { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className="font-semibold text-[11px] dark:text-white">R$ {order.total.toFixed(0)}</p>
                      <span className={cn("text-[9px] px-1 py-0.5 rounded font-medium", getStatusColor(order.status))}>
                        {getStatusLabel(order.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card className="bg-muted/30 border border-border dark:bg-white/[0.03] dark:border-white/[0.15]">
          <CardHeader className="pb-1 pt-3 px-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-1.5 text-foreground">
                <BarChart3 className="w-3.5 h-3.5" />
                Mais Vendidos
              </CardTitle>
              <Button asChild variant="ghost" size="sm" className="h-5 text-[10px] px-1.5">
                <Link to="/dashboard/analytics">
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                  Analytics
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 px-1 pb-1">
            {topProducts.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Package className="w-6 h-6 mx-auto mb-1 opacity-30" />
                <p className="text-[11px]">Sem dados</p>
              </div>
            ) : (
              <TopProductsChart data={topProducts} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
