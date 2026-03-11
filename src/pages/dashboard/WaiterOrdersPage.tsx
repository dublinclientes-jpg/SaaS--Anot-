import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { 
  ClipboardList, DollarSign, ShoppingBag, 
  TrendingUp, Clock, User, Calendar, Filter
} from "lucide-react";
import { format, isToday, isThisWeek, isThisMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/shared/lib/utils";
import { formatCurrency } from "@/shared/lib/formatters";

type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'canceled' | 'all';
type DateFilter = 'today' | 'week' | 'month';

interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  order_type: string;
  status: string;
  total: number;
  subtotal: number;
  delivery_fee: number | null;
  discount: number | null;
  items: any;
  created_at: string;
  table_id: string | null;
  address: any;
  notes: string | null;
  payment_method: string | null;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pendente", color: "bg-yellow-500" },
  confirmed: { label: "Confirmado", color: "bg-blue-500" },
  preparing: { label: "Preparando", color: "bg-orange-500" },
  ready: { label: "Pronto", color: "bg-green-500" },
  delivered: { label: "Entregue", color: "bg-emerald-600" },
  completed: { label: "Concluído", color: "bg-emerald-600" },
  canceled: { label: "Cancelado", color: "bg-red-500" },
};

export default function WaiterOrdersPage() {
  const { staffId, name, storeId } = useStaffAuth();
  const [statusFilter, setStatusFilter] = useState<OrderStatus>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Fetch orders created by this waiter
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['waiter-orders', staffId, storeId],
    queryFn: async () => {
      if (!staffId || !storeId) return [];
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('store_id', storeId)
        .eq('staff_id', staffId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Order[];
    },
    enabled: !!staffId && !!storeId,
    refetchInterval: 30000,
  });

  // Filter orders based on status and date
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      const orderDate = new Date(order.created_at);
      
      switch (dateFilter) {
        case 'today':
          return isToday(orderDate);
        case 'week':
          return isThisWeek(orderDate, { weekStartsOn: 0 });
        case 'month':
          return isThisMonth(orderDate);
        default:
          return true;
      }
    });
  }, [orders, statusFilter, dateFilter]);

  // Calculate statistics
  const stats = useMemo(() => {
    const completedOrders = filteredOrders.filter(o => 
      o.status !== 'canceled' && o.status !== 'pending'
    );
    const totalSales = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const avgTicket = completedOrders.length > 0 
      ? totalSales / completedOrders.length 
      : 0;

    return {
      total: filteredOrders.length,
      completed: completedOrders.length,
      totalSales,
      avgTicket,
    };
  }, [filteredOrders]);

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className="px-4 pt-2 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-primary" />
              Meus Pedidos
            </h1>
            <p className="text-xs text-muted-foreground">
              {name || 'Garçom'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => setIsFilterOpen(true)}
          >
            <Filter className="w-4 h-4" />
            Filtros
          </Button>
        </div>

        {/* Date Filter Pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {[
            { value: 'today', label: 'Hoje' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mês' },
          ].map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setDateFilter(value as DateFilter)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all touch-manipulation",
                dateFilter === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Statistics Cards - 2x2 Grid */}
        <div className="grid grid-cols-2 gap-2">
          <Card className="bg-blue-50 dark:bg-blue-950/30 border-0">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Pedidos</p>
                  <p className="text-lg font-bold">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950/30 border-0">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Finalizados</p>
                  <p className="text-lg font-bold">{stats.completed}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-amber-50 dark:bg-amber-950/30 border-0">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Vendas</p>
                  <p className="text-base font-bold">{formatCurrency(stats.totalSales)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 dark:bg-purple-950/30 border-0">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Ticket Médio</p>
                  <p className="text-base font-bold">{formatCurrency(stats.avgTicket)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Orders List */}
      <ScrollArea className="flex-1 px-4">
        <div className="space-y-2 pb-8">
          {filteredOrders.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <ClipboardList className="w-10 h-10 mx-auto text-muted-foreground mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">Nenhum pedido encontrado</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Ajuste os filtros ou faça novos pedidos
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredOrders.map((order) => {
              const items = Array.isArray(order.items) ? order.items : [];
              const itemCount = items.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
              const config = statusConfig[order.status] || statusConfig.pending;

              return (
                <Card 
                  key={order.id} 
                  className="cursor-pointer active:scale-[0.99] transition-transform touch-manipulation"
                  onClick={() => setSelectedOrder(order)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base">#{order.order_number}</span>
                          <Badge className={cn("text-white text-[10px] px-1.5", config.color)}>
                            {config.label}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {format(new Date(order.created_at), "HH:mm", { locale: ptBR })}
                          </span>
                          <span className="flex items-center gap-1 truncate">
                            <User className="w-3 h-3" />
                            <span className="truncate max-w-[100px]">{order.customer_name}</span>
                          </span>
                        </div>
                        
                        <p className="text-[11px] text-muted-foreground">
                          {itemCount} {itemCount === 1 ? 'item' : 'itens'}
                        </p>
                      </div>
                      
                      <div className="text-right shrink-0">
                        <p className="text-lg font-bold text-primary">
                          {formatCurrency(order.total)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Filter Sheet */}
      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent side="bottom" className="h-auto max-h-[50vh] rounded-t-2xl">
          <SheetHeader className="pb-4">
            <SheetTitle>Filtrar por Status</SheetTitle>
          </SheetHeader>
          
          <div className="grid grid-cols-2 gap-2 pb-6">
            {[
              { value: 'all', label: 'Todos' },
              { value: 'pending', label: 'Pendente' },
              { value: 'confirmed', label: 'Confirmado' },
              { value: 'preparing', label: 'Preparando' },
              { value: 'ready', label: 'Pronto' },
              { value: 'delivered', label: 'Entregue' },
              { value: 'canceled', label: 'Cancelado' },
            ].map(({ value, label }) => (
              <Button
                key={value}
                variant={statusFilter === value ? "default" : "outline"}
                className="h-11 touch-manipulation"
                onClick={() => {
                  setStatusFilter(value as OrderStatus);
                  setIsFilterOpen(false);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      {/* Order Details Sheet */}
      <Sheet open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <SheetContent side="bottom" className="h-[75vh] flex flex-col p-0 rounded-t-2xl">
          <SheetHeader className="p-4 border-b shrink-0">
            <SheetTitle className="flex items-center justify-between">
              <span>Pedido #{selectedOrder?.order_number}</span>
              <Badge className={cn("text-white", statusConfig[selectedOrder?.status || 'pending']?.color)}>
                {statusConfig[selectedOrder?.status || 'pending']?.label}
              </Badge>
            </SheetTitle>
          </SheetHeader>
          
          {selectedOrder && (
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {/* Customer Info */}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <User className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">{selectedOrder.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{selectedOrder.customer_phone}</p>
                  </div>
                </div>
                
                <Separator />
                
                {/* Items */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold">Itens do pedido</h4>
                  {Array.isArray(selectedOrder.items) && selectedOrder.items.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-sm py-2 border-b border-dashed last:border-0">
                      <div className="flex-1">
                        <span className="font-medium">{item.quantity}x</span>{' '}
                        <span>{item.name}</span>
                        {item.complements && item.complements.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {item.complements.map((c: any, cIdx: number) => (
                              <p key={cIdx} className="text-[10px] text-muted-foreground pl-4">
                                + {c.quantity}x {c.name}
                              </p>
                            ))}
                          </div>
                        )}
                        {item.notes && (
                          <p className="text-[10px] text-muted-foreground mt-1 pl-4 italic">
                            Obs: {item.notes}
                          </p>
                        )}
                      </div>
                      <span className="font-medium shrink-0">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                
                <Separator />
                
                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.delivery_fee && selectedOrder.delivery_fee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Taxa de entrega</span>
                      <span>{formatCurrency(selectedOrder.delivery_fee)}</span>
                    </div>
                  )}
                  {selectedOrder.discount && selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Desconto</span>
                      <span>-{formatCurrency(selectedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-3 border-t">
                    <span>Total</span>
                    <span className="text-primary">
                      {formatCurrency(selectedOrder.total)}
                    </span>
                  </div>
                </div>
                
                {/* Payment Method */}
                {selectedOrder.payment_method && (
                  <>
                    <Separator />
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Pagamento:</span>
                      <span className="font-medium">{selectedOrder.payment_method}</span>
                    </div>
                  </>
                )}
                
                {/* Notes */}
                {selectedOrder.notes && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-medium mb-1">Observações</h4>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{selectedOrder.notes}</p>
                    </div>
                  </>
                )}
                
                {/* Date */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-4 border-t">
                  <Calendar className="w-3.5 h-3.5" />
                  Criado em {format(new Date(selectedOrder.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                </div>
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
