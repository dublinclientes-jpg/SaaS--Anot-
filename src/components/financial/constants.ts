import {
  DollarSign, Package, Building2, Utensils, Zap, Droplets,
  Phone, Car, TrendingUp, Receipt, ShoppingCart, ArrowDownRight,
  PiggyBank, Banknote, Wallet, CreditCard
} from "lucide-react";

export type TransactionType = "income" | "expense";
export type PeriodFilter = "today" | "week" | "month" | "custom";

export interface Transaction {
  id: string;
  store_id: string;
  type: TransactionType;
  category: string;
  amount: number;
  description: string | null;
  payment_method: string | null;
  reference_date: string;
  notes: string | null;
  created_at: string;
}

export const EXPENSE_CATEGORIES = [
  { value: "fornecedores", label: "Fornecedores", icon: Package },
  { value: "aluguel", label: "Aluguel", icon: Building2 },
  { value: "funcionarios", label: "Funcionários", icon: Utensils },
  { value: "energia", label: "Energia Elétrica", icon: Zap },
  { value: "agua", label: "Água", icon: Droplets },
  { value: "telefone", label: "Telefone/Internet", icon: Phone },
  { value: "transporte", label: "Transporte", icon: Car },
  { value: "manutencao", label: "Manutenção", icon: Building2 },
  { value: "marketing", label: "Marketing", icon: TrendingUp },
  { value: "impostos", label: "Impostos", icon: Receipt },
  { value: "outros", label: "Outros", icon: DollarSign },
];

export const INCOME_CATEGORIES = [
  { value: "vendas_avulsas", label: "Vendas Avulsas", icon: ShoppingCart },
  { value: "servicos", label: "Serviços", icon: Utensils },
  { value: "reembolso", label: "Reembolso", icon: ArrowDownRight },
  { value: "investimento", label: "Investimento", icon: PiggyBank },
  { value: "outros", label: "Outros", icon: DollarSign },
];

export const PAYMENT_METHODS = [
  { value: "dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "pix", label: "PIX", icon: Wallet },
  { value: "cartao_credito", label: "Cartão de Crédito", icon: CreditCard },
  { value: "cartao_debito", label: "Cartão de Débito", icon: CreditCard },
  { value: "transferencia", label: "Transferência", icon: Building2 },
];

export const CHART_COLORS = {
  income: "hsl(142, 76%, 36%)",
  expense: "hsl(0, 84%, 60%)",
};

export const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(142, 76%, 36%)",
  "hsl(38, 92%, 50%)",
  "hsl(280, 65%, 60%)",
];
