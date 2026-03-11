import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

interface FinancialMetrics {
  totalRevenue: number;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  profitMargin: number;
  ordersRevenue: number;
  expenseCount: number;
}

interface Props {
  metrics: FinancialMetrics;
}

export function FinancialSummaryCards({ metrics }: Props) {
  return (
    <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
      <Card className="shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground">Receita Total</span>
            <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className="text-lg font-bold text-green-600">{formatCurrency(metrics.totalRevenue)}</div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            Vendas: {formatCurrency(metrics.ordersRevenue)}
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground">Despesas</span>
            <TrendingDown className="h-3.5 w-3.5 text-red-500" />
          </div>
          <div className="text-lg font-bold text-red-600">{formatCurrency(metrics.totalExpenses)}</div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {metrics.expenseCount} lançamentos
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground">Saldo</span>
            <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className={cn("text-lg font-bold", metrics.balance >= 0 ? "text-green-600" : "text-red-600")}>
            {formatCurrency(metrics.balance)}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Receita - Despesas</p>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground">Margem</span>
            <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className={cn("text-lg font-bold", metrics.profitMargin >= 0 ? "text-green-600" : "text-red-600")}>
            {metrics.profitMargin.toFixed(1)}%
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Lucro sobre receita</p>
        </CardContent>
      </Card>
    </div>
  );
}
