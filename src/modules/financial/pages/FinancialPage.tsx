import { useState, useMemo } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { format, subDays, startOfDay, endOfDay, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

import { FinancialSummaryCards } from "@/components/financial/FinancialSummaryCards";
import { FinancialCharts } from "@/components/financial/FinancialCharts";
import { TransactionFormDialog } from "@/components/financial/TransactionFormDialog";
import { SalesTable } from "@/components/financial/SalesTable";
import { TransactionsTable } from "@/components/financial/TransactionsTable";
import { Transaction, TransactionType, PeriodFilter, EXPENSE_CATEGORIES } from "@/components/financial/constants";

export default function FinancialPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("month");
  const [customDateRange, setCustomDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined, to: undefined,
  });
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionType, setTransactionType] = useState<TransactionType>("expense");
  const [formData, setFormData] = useState({
    category: "", amount: "", description: "", payment_method: "", reference_date: new Date(), notes: "",
  });

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (periodFilter) {
      case "today": return { start: startOfDay(now), end: endOfDay(now) };
      case "week": return { start: subDays(now, 7), end: endOfDay(now) };
      case "month": return { start: startOfMonth(now), end: endOfMonth(now) };
      case "custom": return { start: customDateRange.from || startOfMonth(now), end: customDateRange.to || endOfMonth(now) };
      default: return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  }, [periodFilter, customDateRange]);

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["financial-transactions", profile?.store_id, dateRange.start, dateRange.end],
    queryFn: async () => {
      if (!profile?.store_id) return [];
      const { data, error } = await supabase
        .from("financial_transactions").select("*")
        .eq("store_id", profile.store_id)
        .gte("reference_date", format(dateRange.start, "yyyy-MM-dd"))
        .lte("reference_date", format(dateRange.end, "yyyy-MM-dd"))
        .order("reference_date", { ascending: false });
      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!profile?.store_id,
  });

  const { data: ordersData = [] } = useQuery({
    queryKey: ["orders-revenue", profile?.store_id, dateRange.start, dateRange.end],
    queryFn: async () => {
      if (!profile?.store_id) return [];
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, customer_phone, total, order_type, payment_method, status, created_at")
        .eq("store_id", profile.store_id)
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile?.store_id,
  });

  const ordersRevenue = useMemo(() => {
    return ordersData.filter(o => o.status !== "canceled").reduce((sum, order) => sum + (order.total || 0), 0);
  }, [ordersData]);

  const metrics = useMemo(() => {
    const incomeTransactions = transactions.filter(t => t.type === "income");
    const expenseTransactions = transactions.filter(t => t.type === "expense");
    const totalIncome = incomeTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
    const totalExpenses = expenseTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
    const totalRevenue = ordersRevenue + totalIncome;
    const balance = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? ((balance / totalRevenue) * 100) : 0;
    return { totalRevenue, totalIncome, totalExpenses, balance, profitMargin, ordersRevenue, expenseCount: expenseTransactions.length };
  }, [transactions, ordersRevenue]);

  const expensesByCategory = useMemo(() => {
    const grouped: Record<string, number> = {};
    transactions.filter(t => t.type === "expense").forEach(t => {
      grouped[t.category] = (grouped[t.category] || 0) + Number(t.amount);
    });
    return Object.entries(grouped).map(([category, amount]) => {
      const categoryInfo = EXPENSE_CATEGORIES.find(c => c.value === category);
      return { name: categoryInfo?.label || category, value: amount };
    });
  }, [transactions]);

  const dailyChartData = useMemo(() => {
    const days: Record<string, { date: string; income: number; expense: number }> = {};
    transactions.forEach(t => {
      const date = t.reference_date;
      if (!days[date]) days[date] = { date, income: 0, expense: 0 };
      if (t.type === "income") days[date].income += Number(t.amount);
      else days[date].expense += Number(t.amount);
    });
    return Object.values(days)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({ ...d, date: format(parseISO(d.date), "dd/MM", { locale: ptBR }) }));
  }, [transactions]);

  const createMutation = useMutation({
    mutationFn: async (data: Partial<Transaction>) => {
      const { error } = await supabase.from("financial_transactions").insert({
        store_id: profile?.store_id, type: transactionType, category: data.category,
        amount: data.amount, description: data.description, payment_method: data.payment_method,
        reference_date: format(formData.reference_date, "yyyy-MM-dd"), notes: data.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["financial-transactions"] }); toast.success("Lançamento criado!"); resetForm(); setIsAddDialogOpen(false); },
    onError: () => { toast.error("Erro ao criar lançamento"); },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Transaction>) => {
      if (!editingTransaction) return;
      const { error } = await supabase.from("financial_transactions").update({
        category: data.category, amount: data.amount, description: data.description,
        payment_method: data.payment_method, reference_date: format(formData.reference_date, "yyyy-MM-dd"), notes: data.notes,
      }).eq("id", editingTransaction.id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["financial-transactions"] }); toast.success("Lançamento atualizado!"); resetForm(); setEditingTransaction(null); setIsAddDialogOpen(false); },
    onError: () => { toast.error("Erro ao atualizar lançamento"); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("financial_transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["financial-transactions"] }); toast.success("Lançamento excluído!"); },
    onError: () => { toast.error("Erro ao excluir lançamento"); },
  });

  const resetForm = () => {
    setFormData({ category: "", amount: "", description: "", payment_method: "", reference_date: new Date(), notes: "" });
    setTransactionType("expense");
  };

  const handleOpenAddDialog = (type: TransactionType) => {
    resetForm(); setTransactionType(type); setEditingTransaction(null); setIsAddDialogOpen(true);
  };

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction); setTransactionType(transaction.type);
    setFormData({
      category: transaction.category, amount: String(transaction.amount),
      description: transaction.description || "", payment_method: transaction.payment_method || "",
      reference_date: parseISO(transaction.reference_date), notes: transaction.notes || "",
    });
    setIsAddDialogOpen(true);
  };

  const handleSubmit = () => {
    const amount = parseFloat(formData.amount.replace(",", "."));
    if (!formData.category || isNaN(amount) || amount <= 0) { toast.error("Preencha todos os campos obrigatórios"); return; }
    const data = { category: formData.category, amount, description: formData.description || null, payment_method: formData.payment_method || null, notes: formData.notes || null };
    editingTransaction ? updateMutation.mutate(data) : createMutation.mutate(data);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base font-semibold">Financeiro</h1>
          <p className="text-[11px] text-muted-foreground">Controle de entradas e saídas</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Select value={periodFilter} onValueChange={(v) => setPeriodFilter(v as PeriodFilter)}>
            <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">7 dias</SelectItem>
              <SelectItem value="month">Mês</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => handleOpenAddDialog("income")} className="h-8 text-xs gap-1.5">
            <ArrowUpRight className="h-3.5 w-3.5 text-green-600" /> Entrada
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleOpenAddDialog("expense")} className="h-8 text-xs gap-1.5">
            <ArrowDownRight className="h-3.5 w-3.5 text-red-600" /> Saída
          </Button>
        </div>
      </div>

      <FinancialSummaryCards metrics={metrics} />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-8 bg-muted/50">
          <TabsTrigger value="overview" className="text-xs h-7">Visão Geral</TabsTrigger>
          <TabsTrigger value="sales" className="text-xs h-7">Vendas</TabsTrigger>
          <TabsTrigger value="transactions" className="text-xs h-7">Lançamentos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <FinancialCharts dailyChartData={dailyChartData} expensesByCategory={expensesByCategory} />
        </TabsContent>

        <TabsContent value="sales">
          <SalesTable ordersData={ordersData} ordersRevenue={ordersRevenue} />
        </TabsContent>

        <TabsContent value="transactions">
          <TransactionsTable
            transactions={transactions}
            onEdit={handleEditTransaction}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
        </TabsContent>
      </Tabs>

      <TransactionFormDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        transactionType={transactionType}
        isEditing={!!editingTransaction}
        formData={formData}
        onFormChange={(partial) => setFormData(prev => ({ ...prev, ...partial }))}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}
