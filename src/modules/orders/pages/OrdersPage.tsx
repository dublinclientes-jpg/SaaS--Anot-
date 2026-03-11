// Orders Management - Anotô SaaS - Refactored with sub-components
import { useEffect, useState, useMemo, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import { ShoppingBag, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useStockNotifications } from "@/modules/orders/hooks/useStockNotifications";
import { OrderDetailsModal } from "@/components/admin/OrderDetailsModal";
import { printComanda, showPrintResultToast, type PrintConfig } from "@/services/PrintService";
import type { ComandaData } from "@/shared/lib/thermalPrinter";
import type { DashboardContext, Order, OrderItem } from "@/types";

// Extracted sub-components
import { OrdersHeader } from "@/components/orders/OrdersHeader";
import { OrdersSummaryCards } from "@/components/orders/OrdersSummaryCards";
import { OrdersHourlyChart } from "@/components/orders/OrdersHourlyChart";
import { OrdersStatusFilters } from "@/components/orders/OrdersStatusFilters";
import { OrdersListItem } from "@/components/orders/OrdersListItem";

const statusFlow = ["pending", "confirmed", "preparing", "ready", "delivering", "delivered", "completed"];
const PAGE_SIZE = 50;

// ============================================
// Data fetching
// ============================================

interface OrdersQueryParams {
  storeId: string;
  startDate: string;
  endDate: string;
  page: number;
}

async function fetchOrdersPage({ storeId, startDate, endDate, page }: OrdersQueryParams) {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, error, count } = await supabase
    .from("orders")
    .select("*", { count: "exact" })
    .eq("store_id", storeId)
    .gte("created_at", startDate)
    .lte("created_at", endDate)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw error;

  const orders: Order[] = (data || []).map(o => ({
    ...o,
    items: (o.items as unknown as OrderItem[]) || []
  }));

  return { orders, totalCount: count || 0 };
}

// ============================================
// Component
// ============================================

export default function OrdersPage() {
  const { store } = useOutletContext<DashboardContext>();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<string>("active");
  const [sourceFilter] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [periodFilter, setPeriodFilter] = useState<string>("day");
  const [customDateStart, setCustomDateStart] = useState<Date | null>(null);
  const [customDateEnd, setCustomDateEnd] = useState<Date | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  useStockNotifications({ storeId: store?.id, enabled: !!store?.id });

  // Calculate date range
  const dateRange = useMemo(() => {
    const now = new Date();
    switch (periodFilter) {
      case "week":
        return { start: startOfWeek(now, { weekStartsOn: 0 }), end: endOfWeek(now, { weekStartsOn: 0 }) };
      case "month":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "year":
        return { start: startOfYear(now), end: endOfYear(now) };
      case "custom":
        if (customDateStart && customDateEnd) {
          return { start: startOfDay(customDateStart), end: endOfDay(customDateEnd) };
        }
        return { start: startOfDay(now), end: endOfDay(now) };
      default:
        return { start: startOfDay(selectedDate), end: endOfDay(selectedDate) };
    }
  }, [periodFilter, selectedDate, customDateStart, customDateEnd]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [periodFilter, selectedDate, customDateStart, customDateEnd]);

  // Main query with server-side pagination
  const { data: queryResult, isLoading: loading } = useQuery({
    queryKey: ["orders", store?.id, dateRange.start.toISOString(), dateRange.end.toISOString(), page],
    queryFn: () => fetchOrdersPage({
      storeId: store.id,
      startDate: dateRange.start.toISOString(),
      endDate: dateRange.end.toISOString(),
      page,
    }),
    enabled: !!store?.id,
    placeholderData: (prev) => prev,
  });

  const orders = queryResult?.orders ?? [];
  const totalCount = queryResult?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Real-time subscription
  useEffect(() => {
    if (!store?.id) return;
    const channel = supabase
      .channel("orders-changes-rq")
      .on("postgres_changes", {
        event: "*", schema: "public", table: "orders",
        filter: `store_id=eq.${store.id}`
      }, (payload) => {
        if (payload.eventType === "INSERT") toast.success("Novo pedido recebido! 🎉");
        queryClient.invalidateQueries({ queryKey: ["orders", store.id] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats", store.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [store?.id, queryClient]);

  const updateOrderStatus = useCallback(async (orderId: string, newStatus: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("atualizar_status_pedido", {
        body: { pedido_id: orderId, novo_status: newStatus },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Erro ao atualizar status");
      const statusLabels: Record<string, string> = {
        pending: "Pendente", confirmed: "Confirmado", preparing: "Preparando",
        ready: "Pronto", delivering: "Em entrega", delivered: "Entregue",
        completed: "Concluído", canceled: "Cancelado",
      };
      toast.success(`Pedido atualizado para ${statusLabels[newStatus] || newStatus}`);
      if (data?.whatsapp?.sent) toast.success("Mensagem WhatsApp enviada automaticamente! 📱");
      queryClient.invalidateQueries({ queryKey: ["orders", store?.id] });
    } catch (error: any) {
      console.error("Error updating order status:", error);
      toast.error(error.message || "Erro ao atualizar");
    }
  }, [store?.id, queryClient]);

  const deleteOrder = useCallback(async (orderId: string) => {
    try {
      const { error } = await supabase.from("orders").delete().eq("id", orderId);
      if (error) throw error;
      toast.success("Pedido excluído");
      queryClient.invalidateQueries({ queryKey: ["orders", store?.id] });
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir");
    }
  }, [store?.id, queryClient]);

  const printOrder = useCallback(async (order: Order) => {
    const comandaData: ComandaData = {
      order_number: order.order_number,
      hora: format(new Date(order.created_at), "HH:mm"),
      cliente: order.customer_name,
      whatsapp: order.customer_phone,
      forma_pagamento: order.payment_method || "Não informado",
      items: order.items.map(item => ({ qty: item.quantity, nome: item.name, observacao: item.notes })),
      total: order.total,
      taxa_entrega: order.delivery_fee,
      tipo_servico: order.order_type as 'delivery' | 'pickup' | 'dine_in',
      endereco: typeof order.address === 'object' && order.address
        ? `${order.address.street || ''}, ${order.address.number || ''} - ${order.address.neighborhood || ''}`
        : undefined,
    };
    const printConfig: PrintConfig = {
      printerWidth: (store?.printer_width || '80mm') as any,
      printNodePrinterId: store?.printnode_printer_id || undefined,
      storeId: store?.id,
      orderId: order.id,
      orderNumber: order.order_number,
      maxRetries: store?.printnode_max_retries ?? 2,
      logoUrl: store?.logo_url || undefined,
      storeInfo: {
        nome: store?.name, telefone: store?.phone,
        endereco: store?.address,
        mensagemPersonalizada: store?.print_footer_message || undefined,
      },
    };
    const result = await printComanda(comandaData, printConfig);
    showPrintResultToast(result, order.order_number);
  }, [store]);

  const getNextStatus = (currentStatus: string) => {
    const idx = statusFlow.indexOf(currentStatus);
    return idx < statusFlow.length - 1 ? statusFlow[idx + 1] : null;
  };

  // Client-side filters
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSource = sourceFilter === "all" || order.order_source === sourceFilter;
      if (!matchesSource) return false;
      if (store?.use_comanda_mode === false) return true;
      if (filter === "active") return !["completed", "canceled"].includes(order.status);
      if (filter === "pending") return order.status === "pending";
      if (filter === "completed") return order.status === "completed";
      return true;
    });
  }, [orders, filter, sourceFilter, store?.use_comanda_mode]);

  const financialSummary = useMemo(() => {
    const validOrders = orders.filter(o => o.status !== "canceled");
    const totalSold = validOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = validOrders.length;
    const averageTicket = totalOrders > 0 ? totalSold / totalOrders : 0;
    return { totalSold, totalOrders, averageTicket };
  }, [orders]);

  const orderCounts = useMemo(() => ({
    active: orders.filter(o => !["completed", "canceled"].includes(o.status)).length,
    pending: orders.filter(o => o.status === "pending").length,
    completed: orders.filter(o => o.status === "completed").length,
  }), [orders]);

  const goToPreviousDay = () => setSelectedDate(prev => new Date(prev.getTime() - 86400000));
  const goToNextDay = () => setSelectedDate(prev => new Date(prev.getTime() + 86400000));
  const goToToday = () => setSelectedDate(new Date());

  if (loading && !queryResult) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-24" />
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-14" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 md:space-y-3">
      <OrdersHeader
        activeOrdersCount={orderCounts.active}
        selectedDate={selectedDate}
        onPreviousDay={goToPreviousDay}
        onNextDay={goToNextDay}
        onToday={goToToday}
      />

      <OrdersSummaryCards summary={financialSummary} />

      <OrdersHourlyChart orders={orders.filter(o => o.status !== "canceled").map(o => ({
        id: o.id, total: o.total, status: o.status, created_at: o.created_at
      }))} />

      {store?.use_comanda_mode !== false && (
        <OrdersStatusFilters
          filter={filter}
          onFilterChange={setFilter}
          periodFilter={periodFilter}
          onPeriodFilterChange={setPeriodFilter}
          customDateStart={customDateStart}
          customDateEnd={customDateEnd}
          onCustomDateStartChange={setCustomDateStart}
          onCustomDateEndChange={setCustomDateEnd}
          orderCounts={orderCounts}
        />
      )}

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-6 bg-muted/20 rounded-lg">
          <ShoppingBag className="w-6 h-6 mx-auto mb-1.5 text-muted-foreground/50" />
          <p className="text-[10px] text-muted-foreground">Nenhum pedido encontrado</p>
        </div>
      ) : (
        <Card className="border-border/40 overflow-hidden">
          <div className="divide-y divide-border/50">
            <AnimatePresence>
              {filteredOrders.map((order, index) => (
                <OrdersListItem
                  key={order.id}
                  order={order}
                  index={index}
                  onViewDetails={(o) => { setSelectedOrder(o); setModalOpen(true); }}
                />
              ))}
            </AnimatePresence>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <ChevronLeft className="w-3 h-3 mr-1" /> Anterior
          </Button>
          <span className="text-xs text-muted-foreground">{page} de {totalPages}</span>
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            Próxima <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      )}

      <OrderDetailsModal
        order={selectedOrder}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onUpdateStatus={updateOrderStatus}
        onDelete={deleteOrder}
        onPrint={printOrder}
        useComandaMode={store?.use_comanda_mode !== false}
        getNextStatus={getNextStatus}
      />
    </div>
  );
}
