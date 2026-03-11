import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

interface OrderData {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  order_type: string;
  payment_method: string | null;
  status: string;
  created_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  preparing: "Preparando",
  ready: "Pronto",
  delivering: "Entregando",
  delivered: "Entregue",
  completed: "Concluído",
  canceled: "Cancelado",
};

interface Props {
  ordersData: OrderData[];
  ordersRevenue: number;
}

export function SalesTable({ ordersData, ordersRevenue }: Props) {
  const activeOrders = ordersData.filter(o => o.status !== "canceled");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vendas (Pedidos)</CardTitle>
        <CardDescription>
          {activeOrders.length} pedidos no período • Total: {formatCurrency(ordersRevenue)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordersData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma venda no período
                  </TableCell>
                </TableRow>
              ) : (
                ordersData.map((order) => (
                  <TableRow key={order.id} className={order.status === "canceled" ? "opacity-50" : ""}>
                    <TableCell className="font-medium">#{order.order_number}</TableCell>
                    <TableCell>
                      {format(new Date(order.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </TableCell>
                    <TableCell>{order.customer_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {order.order_type === "delivery" ? "🛵 Delivery" :
                         order.order_type === "pickup" ? "🏪 Retirada" : "🍽️ Mesa"}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">
                      {order.payment_method?.replace("_", " ") || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={order.status === "canceled" ? "destructive" : order.status === "completed" ? "default" : "secondary"}>
                        {STATUS_LABELS[order.status] || order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className={cn(
                      "text-right font-medium",
                      order.status === "canceled" ? "text-muted-foreground line-through" : "text-green-600"
                    )}>
                      {formatCurrency(order.total)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
