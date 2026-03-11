import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/shared/lib/formatters";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  Gift, Star, Settings, Users, Plus, Edit2, Trash2, 
  Coins, ArrowUpRight, ArrowDownRight, History, Crown, Medal, Shield, Check, ChevronLeft
} from "lucide-react";

interface LoyaltySettings {
  id: string;
  store_id: string;
  is_enabled: boolean;
  points_per_currency: number;
  min_order_for_points: number;
  welcome_bonus: number;
  tiers_enabled: boolean;
  tier_bronze_min: number;
  tier_bronze_bonus: number;
  tier_silver_min: number;
  tier_silver_bonus: number;
  tier_gold_min: number;
  tier_gold_bonus: number;
}

interface LoyaltyReward {
  id: string;
  name: string;
  description: string | null;
  points_required: number;
  reward_type: string;
  reward_value: number | null;
  is_percentage: boolean;
  is_active: boolean;
  redemptions_count: number;
}

interface CustomerPoints {
  id: string;
  customer_phone: string;
  customer_cpf: string | null;
  customer_name: string;
  total_points: number;
  lifetime_points: number;
  updated_at: string;
  tier: string;
}

interface PointTransaction {
  id: string;
  customer_phone: string;
  customer_cpf: string | null;
  points: number;
  type: string;
  description: string | null;
  created_at: string;
}

interface LoyaltyManagerProps {
  storeId: string;
}

// Inline views for content swap (no nested modals)
type InlineView = "main" | "reward-form" | "customer-detail";

export function LoyaltyManager({ storeId }: LoyaltyManagerProps) {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [customers, setCustomers] = useState<CustomerPoints[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [saving, setSaving] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerPeriodFilter, setCustomerPeriodFilter] = useState("7days");
  const [historyPeriodFilter, setHistoryPeriodFilter] = useState("7days");
  // Inline view state (replaces nested dialogs)
  const [inlineView, setInlineView] = useState<InlineView>("main");
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerPoints | null>(null);
  const [customerTransactions, setCustomerTransactions] = useState<PointTransaction[]>([]);
  const [loadingCustomerTx, setLoadingCustomerTx] = useState(false);

  const [rewardForm, setRewardForm] = useState({
    name: "", description: "", points_required: 100,
    reward_type: "discount", reward_value: 10, is_percentage: false,
  });

  useEffect(() => { loadData(); }, [storeId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: settingsData } = await supabase.from("loyalty_settings").select("*").eq("store_id", storeId).maybeSingle();
      if (settingsData) setSettings(settingsData as LoyaltySettings);

      const { data: rewardsData } = await supabase.from("loyalty_rewards").select("*").eq("store_id", storeId).order("points_required", { ascending: true });
      setRewards((rewardsData as LoyaltyReward[]) || []);

      const { data: customersData } = await supabase.from("customer_points").select("*").eq("store_id", storeId).order("total_points", { ascending: false }).limit(50);
      setCustomers((customersData as CustomerPoints[]) || []);

      const { data: transactionsData } = await supabase.from("point_transactions").select("*").eq("store_id", storeId).order("created_at", { ascending: false }).limit(100);
      setTransactions((transactionsData as PointTransaction[]) || []);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar dados de fidelidade");
    } finally { setLoading(false); }
  };

  const toggleLoyalty = async (enabled: boolean) => {
    setSaving(true);
    try {
      if (settings) {
        const { error } = await supabase.from("loyalty_settings").update({ is_enabled: enabled }).eq("id", settings.id);
        if (error) throw error;
        setSettings({ ...settings, is_enabled: enabled });
      } else {
        const { data, error } = await supabase.from("loyalty_settings").insert({
          store_id: storeId, is_enabled: enabled, points_per_currency: 1, min_order_for_points: 0,
          welcome_bonus: 0, tiers_enabled: false, tier_bronze_min: 0, tier_bronze_bonus: 0,
          tier_silver_min: 500, tier_silver_bonus: 5, tier_gold_min: 1500, tier_gold_bonus: 10,
        }).select().single();
        if (error) throw error;
        setSettings(data as LoyaltySettings);
      }
      toast.success(enabled ? "Programa ativado!" : "Programa desativado");
    } catch { toast.error("Erro ao atualizar"); }
    finally { setSaving(false); }
  };

  const saveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("loyalty_settings").update({
        points_per_currency: settings.points_per_currency, min_order_for_points: settings.min_order_for_points,
        welcome_bonus: settings.welcome_bonus, tiers_enabled: settings.tiers_enabled,
        tier_bronze_min: settings.tier_bronze_min, tier_bronze_bonus: settings.tier_bronze_bonus,
        tier_silver_min: settings.tier_silver_min, tier_silver_bonus: settings.tier_silver_bonus,
        tier_gold_min: settings.tier_gold_min, tier_gold_bonus: settings.tier_gold_bonus,
      }).eq("id", settings.id);
      if (error) throw error;
      toast.success("Configurações salvas!");
    } catch { toast.error("Erro ao salvar"); }
    finally { setSaving(false); }
  };

  const openRewardForm = (reward?: LoyaltyReward) => {
    if (reward) {
      setEditingReward(reward);
      setRewardForm({ name: reward.name, description: reward.description || "", points_required: reward.points_required,
        reward_type: reward.reward_type, reward_value: reward.reward_value || 0, is_percentage: reward.is_percentage });
    } else {
      setEditingReward(null);
      setRewardForm({ name: "", description: "", points_required: 100, reward_type: "discount", reward_value: 10, is_percentage: false });
    }
    setInlineView("reward-form");
  };

  const saveReward = async () => {
    if (!rewardForm.name.trim()) { toast.error("Digite o nome"); return; }
    setSaving(true);
    try {
      const data = { store_id: storeId, name: rewardForm.name.trim(), description: rewardForm.description.trim() || null,
        points_required: rewardForm.points_required, reward_type: rewardForm.reward_type,
        reward_value: rewardForm.reward_value, is_percentage: rewardForm.is_percentage };
      if (editingReward) {
        const { error } = await supabase.from("loyalty_rewards").update(data).eq("id", editingReward.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("loyalty_rewards").insert(data);
        if (error) throw error;
      }
      toast.success(editingReward ? "Atualizada!" : "Criada!");
      setInlineView("main");
      loadData();
    } catch { toast.error("Erro ao salvar"); }
    finally { setSaving(false); }
  };

  const toggleRewardActive = async (reward: LoyaltyReward) => {
    try {
      const { error } = await supabase.from("loyalty_rewards").update({ is_active: !reward.is_active }).eq("id", reward.id);
      if (error) throw error;
      setRewards(rewards.map(r => r.id === reward.id ? { ...r, is_active: !r.is_active } : r));
    } catch { toast.error("Erro"); }
  };

  const deleteReward = async (reward: LoyaltyReward) => {
    if (!confirm("Excluir esta recompensa?")) return;
    try {
      const { error } = await supabase.from("loyalty_rewards").delete().eq("id", reward.id);
      if (error) throw error;
      setRewards(rewards.filter(r => r.id !== reward.id));
      toast.success("Excluída");
    } catch { toast.error("Erro"); }
  };

  const openCustomerDetail = async (customer: CustomerPoints) => {
    setSelectedCustomer(customer);
    setInlineView("customer-detail");
    setLoadingCustomerTx(true);
    try {
      const { data } = await supabase.from("point_transactions").select("*").eq("store_id", storeId)
        .or(customer.customer_cpf ? `customer_cpf.eq.${customer.customer_cpf},customer_phone.eq.${customer.customer_phone}` : `customer_phone.eq.${customer.customer_phone}`)
        .order("created_at", { ascending: false }).limit(50);
      setCustomerTransactions((data as PointTransaction[]) || []);
    } catch { /* ignore */ }
    finally { setLoadingCustomerTx(false); }
  };

  const getRewardTypeLabel = (type: string) => {
    switch (type) { case "discount": return "Desconto"; case "free_item": return "Item Grátis"; case "free_delivery": return "Entrega Grátis"; default: return type; }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "earned": case "bonus": return <ArrowUpRight className="w-3.5 h-3.5 text-green-500" />;
      case "redeemed": return <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />;
      default: return <Coins className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const getTierInfo = (tier: string) => {
    switch (tier) {
      case "gold": return { label: "Ouro", color: "text-yellow-600", bgColor: "bg-gradient-to-r from-yellow-500/15 to-amber-500/15", badgeBg: "bg-gradient-to-r from-yellow-500 to-amber-500 text-white", icon: Crown };
      case "silver": return { label: "Prata", color: "text-slate-500", bgColor: "bg-gradient-to-r from-slate-400/15 to-slate-300/15", badgeBg: "bg-gradient-to-r from-slate-500 to-slate-400 text-white", icon: Medal };
      default: return { label: "Bronze", color: "text-amber-700", bgColor: "bg-gradient-to-r from-amber-800/15 to-amber-600/15", badgeBg: "bg-gradient-to-r from-amber-800 to-amber-600 text-white", icon: Shield };
    }
  };

  const calculateTier = (lifetimePoints: number) => {
    if (!settings?.tiers_enabled) return "bronze";
    if (lifetimePoints >= settings.tier_gold_min) return "gold";
    if (lifetimePoints >= settings.tier_silver_min) return "silver";
    return "bronze";
  };

  const formatCPF = (cpf: string) => {
    if (!cpf) return "";
    const c = cpf.replace(/\D/g, '');
    if (c.length !== 11) return cpf;
    return `${c.slice(0,3)}.${c.slice(3,6)}.${c.slice(6,9)}-${c.slice(9)}`;
  };

  const filterByPeriod = (dateStr: string | null, filter: string) => {
    if (filter === "all" || !dateStr) return filter === "all";
    const date = new Date(dateStr);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    switch (filter) {
      case "7days": return daysDiff <= 7;
      case "30days": return daysDiff <= 30;
      default: return true;
    }
  };

  const filteredCustomers = customers.filter(c => {
    if (!filterByPeriod(c.updated_at, customerPeriodFilter)) return false;
    if (!customerSearch.trim()) return true;
    const s = customerSearch.toLowerCase();
    return c.customer_name.toLowerCase().includes(s) || c.customer_phone.includes(s) || (c.customer_cpf && c.customer_cpf.includes(customerSearch.replace(/\D/g, '')));
  });

  const filteredTransactions = transactions.filter(tx => filterByPeriod(tx.created_at, historyPeriodFilter));

  const totalCustomers = customers.length;
  const totalPointsIssued = customers.reduce((sum, c) => sum + c.lifetime_points, 0);
  const activeRewards = rewards.filter(r => r.is_active).length;

  if (loading) {
    return <div className="space-y-3"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-2 gap-2">{[1,2,3,4].map(i => <Skeleton key={i} className="h-16" />)}</div></div>;
  }

  // ── Inline: Reward Form ──
  if (inlineView === "reward-form") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border/40">
          <Button variant="ghost" size="sm" onClick={() => setInlineView("main")} className="h-7 w-7 p-0">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <p className="text-sm font-semibold">{editingReward ? "Editar Recompensa" : "Nova Recompensa"}</p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">Nome</Label>
            <Input placeholder="Ex: Desconto de R$10" className="h-8 text-xs" value={rewardForm.name} onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Descrição</Label>
            <Textarea placeholder="Descrição..." rows={2} className="text-xs resize-none" value={rewardForm.description} onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Pontos necessários</Label>
              <Input type="number" min={1} className="h-8 text-xs" value={rewardForm.points_required} onChange={(e) => setRewardForm({ ...rewardForm, points_required: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tipo</Label>
              <Select value={rewardForm.reward_type} onValueChange={(v) => setRewardForm({ ...rewardForm, reward_type: v })}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="discount">Desconto</SelectItem>
                  <SelectItem value="free_delivery">Entrega Grátis</SelectItem>
                  <SelectItem value="free_item">Item Grátis</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {rewardForm.reward_type === "discount" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Valor</Label>
                <Input type="number" min={0} className="h-8 text-xs" value={rewardForm.reward_value} onChange={(e) => setRewardForm({ ...rewardForm, reward_value: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Formato</Label>
                <Select value={rewardForm.is_percentage ? "percentage" : "fixed"} onValueChange={(v) => setRewardForm({ ...rewardForm, is_percentage: v === "percentage" })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">R$ Fixo</SelectItem>
                    <SelectItem value="percentage">%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={() => setInlineView("main")} className="h-7 text-xs">Cancelar</Button>
          <Button size="sm" onClick={saveReward} disabled={saving} className="h-7 text-xs">{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </div>
    );
  }

  // ── Inline: Customer Detail ──
  if (inlineView === "customer-detail" && selectedCustomer) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border/40">
          <Button variant="ghost" size="sm" onClick={() => setInlineView("main")} className="h-7 w-7 p-0">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div>
            <p className="text-sm font-semibold flex items-center gap-1.5"><History className="w-3.5 h-3.5" /> {selectedCustomer.customer_name}</p>
            <p className="text-[10px] text-muted-foreground">{selectedCustomer.customer_phone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")}</p>
          </div>
        </div>
        <div className="bg-muted/30 rounded-lg p-3 space-y-1 text-xs">
          {selectedCustomer.customer_cpf && (
            <div className="flex justify-between"><span className="text-muted-foreground">CPF</span><span className="font-mono text-[11px]">{formatCPF(selectedCustomer.customer_cpf)}</span></div>
          )}
          <div className="flex justify-between"><span className="text-muted-foreground">Saldo</span><span className="font-bold text-primary">{selectedCustomer.total_points} pts</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Total acumulado</span><span>{selectedCustomer.lifetime_points} pts</span></div>
        </div>
        <div className="space-y-1">
          {loadingCustomerTx ? [1,2,3].map(i => <Skeleton key={i} className="h-9" />) :
           customerTransactions.length === 0 ? <p className="text-center text-xs text-muted-foreground py-4">Sem transações</p> :
           customerTransactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2">
                {getTransactionIcon(tx.type)}
                <div>
                  <p className="text-[11px]">{tx.description || tx.type}</p>
                  <p className="text-[9px] text-muted-foreground">{format(new Date(tx.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}</p>
                </div>
              </div>
              <span className={`text-xs font-bold ${tx.points > 0 ? "text-green-500" : "text-red-500"}`}>
                {tx.points > 0 ? "+" : ""}{tx.points}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Main View ──
  return (
    <div className="space-y-3">
      {/* Header with toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-primary" /> Programa de Fidelidade
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">{settings?.is_enabled ? "Ativo" : "Inativo"}</span>
          <Switch checked={settings?.is_enabled || false} onCheckedChange={toggleLoyalty} disabled={saving} />
        </div>
      </div>

      {!settings?.is_enabled ? (
        <div className="text-center py-10 text-muted-foreground">
          <Gift className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-xs">Ative para recompensar seus clientes com pontos</p>
          <Button onClick={() => toggleLoyalty(true)} disabled={saving} size="sm" className="mt-3 gap-1.5 h-8 text-xs">
            <Star className="w-3.5 h-3.5" /> Ativar Programa
          </Button>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Clientes", value: totalCustomers },
              { label: "Pontos", value: totalPointsIssued.toLocaleString() },
              { label: "Recompensas", value: activeRewards },
              { label: "Taxa", value: `${settings.points_per_currency}x` },
            ].map(s => (
              <div key={s.label} className="bg-muted/30 rounded-lg p-2.5 text-center">
                <p className="text-sm font-bold">{s.value}</p>
                <p className="text-[9px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Tabs - fixed height content */}
          <Tabs defaultValue="settings" className="space-y-3">
            <TabsList className="flex-wrap h-8">
              <TabsTrigger value="settings" className="gap-1 text-[11px] h-7"><Settings className="w-3 h-3" /> Config</TabsTrigger>
              <TabsTrigger value="tiers" className="gap-1 text-[11px] h-7"><Crown className="w-3 h-3" /> Níveis</TabsTrigger>
              <TabsTrigger value="rewards" className="gap-1 text-[11px] h-7"><Gift className="w-3 h-3" /> Recompensas</TabsTrigger>
              <TabsTrigger value="customers" className="gap-1 text-[11px] h-7"><Users className="w-3 h-3" /> Clientes</TabsTrigger>
              <TabsTrigger value="history" className="gap-1 text-[11px] h-7"><History className="w-3 h-3" /> Histórico</TabsTrigger>
            </TabsList>

            <TabsContent value="settings">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">Pontos por R$1</Label>
                    <Input type="number" min={0} step={0.1} className="h-7 text-xs" value={settings.points_per_currency}
                      onChange={(e) => setSettings({ ...settings, points_per_currency: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">Pedido mínimo</Label>
                    <Input type="number" min={0} className="h-7 text-xs" value={settings.min_order_for_points}
                      onChange={(e) => setSettings({ ...settings, min_order_for_points: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">Bônus boas-vindas</Label>
                    <Input type="number" min={0} className="h-7 text-xs" value={settings.welcome_bonus}
                      onChange={(e) => setSettings({ ...settings, welcome_bonus: parseInt(e.target.value) || 0 })} />
                  </div>
                </div>
                <Button onClick={saveSettings} disabled={saving} size="sm" className="h-7 text-xs">{saving ? "Salvando..." : "Salvar"}</Button>
              </div>
            </TabsContent>

            <TabsContent value="tiers">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground">Níveis de Fidelidade</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground">{settings.tiers_enabled ? "Ativo" : "Off"}</span>
                    <Switch checked={settings.tiers_enabled} onCheckedChange={(c) => setSettings({ ...settings, tiers_enabled: c })} />
                  </div>
                </div>
                {settings.tiers_enabled ? (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { 
                          key: "bronze", icon: Shield, label: "Bronze",
                          gradient: "from-amber-800/20 via-amber-700/10 to-amber-900/20",
                          borderColor: "border-amber-700/30",
                          iconColor: "text-amber-700",
                          badgeBg: "bg-gradient-to-r from-amber-800 to-amber-600",
                          min: settings.tier_bronze_min, bonus: settings.tier_bronze_bonus,
                          setMin: (v: number) => setSettings({...settings, tier_bronze_min: v}),
                          setBonus: (v: number) => setSettings({...settings, tier_bronze_bonus: v}),
                        },
                        { 
                          key: "silver", icon: Medal, label: "Prata",
                          gradient: "from-slate-300/20 via-slate-200/10 to-slate-400/20",
                          borderColor: "border-slate-400/30",
                          iconColor: "text-slate-500",
                          badgeBg: "bg-gradient-to-r from-slate-500 to-slate-400",
                          min: settings.tier_silver_min, bonus: settings.tier_silver_bonus,
                          setMin: (v: number) => setSettings({...settings, tier_silver_min: v}),
                          setBonus: (v: number) => setSettings({...settings, tier_silver_bonus: v}),
                        },
                        { 
                          key: "gold", icon: Crown, label: "Ouro",
                          gradient: "from-yellow-400/20 via-amber-300/10 to-yellow-500/20",
                          borderColor: "border-yellow-500/40",
                          iconColor: "text-yellow-600",
                          badgeBg: "bg-gradient-to-r from-yellow-500 to-amber-500",
                          min: settings.tier_gold_min, bonus: settings.tier_gold_bonus,
                          setMin: (v: number) => setSettings({...settings, tier_gold_min: v}),
                          setBonus: (v: number) => setSettings({...settings, tier_gold_bonus: v}),
                        },
                      ].map(t => (
                        <div key={t.key} className={`relative rounded-xl border ${t.borderColor} bg-gradient-to-br ${t.gradient} p-3 space-y-2.5 overflow-hidden`}>
                          {/* Decorative shimmer */}
                          <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                          {/* Badge header */}
                          <div className="flex items-center gap-2">
                            <div className={`w-7 h-7 rounded-lg ${t.badgeBg} flex items-center justify-center shadow-sm`}>
                              <t.icon className="w-3.5 h-3.5 text-white" />
                            </div>
                            <span className={`text-xs font-bold ${t.iconColor} tracking-wide`}>{t.label}</span>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[9px] text-muted-foreground">Pts mínimos</Label>
                            <Input type="number" min={0} className="h-6 text-[11px] bg-background/60" value={t.min} onChange={(e) => t.setMin(parseInt(e.target.value) || 0)} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[9px] text-muted-foreground">Bônus %</Label>
                            <Input type="number" min={0} className="h-6 text-[11px] bg-background/60" value={t.bonus} onChange={(e) => t.setBonus(parseFloat(e.target.value) || 0)} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <Button onClick={saveSettings} disabled={saving} size="sm" className="h-7 text-xs">{saving ? "Salvando..." : "Salvar Níveis"}</Button>
                  </>
                ) : (
                  <div className="text-center py-4 text-muted-foreground"><Crown className="w-6 h-6 mx-auto mb-1 opacity-30" /><p className="text-[11px]">Ative para bônus progressivos</p></div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="rewards">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground">Recompensas</p>
                  <Button onClick={() => openRewardForm()} size="sm" className="h-6 text-[10px] gap-1 px-2"><Plus className="w-3 h-3" /> Nova</Button>
                </div>
                {rewards.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground"><Gift className="w-6 h-6 mx-auto mb-1 opacity-30" /><p className="text-[11px]">Nenhuma recompensa</p></div>
                ) : (
                  <div className="space-y-1">
                    {rewards.map((r) => (
                      <div key={r.id} className={`flex items-center justify-between p-2 rounded-lg border border-border ${r.is_active ? "" : "opacity-50"}`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <Star className="w-3.5 h-3.5 text-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium truncate">{r.name}</p>
                            <p className="text-[9px] text-muted-foreground">
                              {r.points_required} pts · {getRewardTypeLabel(r.reward_type)}
                              {r.reward_type === "discount" && r.reward_value && <> · {r.is_percentage ? `${r.reward_value}%` : formatCurrency(r.reward_value)}</>}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openRewardForm(r)}><Edit2 className="w-2.5 h-2.5" /></Button>
                          <Switch checked={r.is_active} onCheckedChange={() => toggleRewardActive(r)} />
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteReward(r)}><Trash2 className="w-2.5 h-2.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="customers">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Users className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                    <Input placeholder="Buscar..." className="pl-7 h-7 text-[11px]" value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
                  </div>
                  <Select value={customerPeriodFilter} onValueChange={setCustomerPeriodFilter}>
                    <SelectTrigger className="w-[130px] h-7 text-[11px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7days">Últimos 7 dias</SelectItem>
                      <SelectItem value="30days">Últimos 30 dias</SelectItem>
                      <SelectItem value="all">Todos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {filteredCustomers.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">
                    <Users className="w-6 h-6 mx-auto mb-1 opacity-30" />
                    <p className="text-[11px]">{customerSearch ? "Nenhum encontrado" : "Nenhum cliente com pontos"}</p>
                    {!customerSearch && (
                      <div className="max-w-[200px] mx-auto text-[9px] mt-2 space-y-0.5">
                        <p>Clientes são adicionados quando:</p>
                        <ul className="text-left bg-muted/30 p-1.5 rounded space-y-0.5">
                          <li className="flex items-center gap-1"><Check className="w-2.5 h-2.5 text-green-500 shrink-0" />Programa ativo</li>
                          <li className="flex items-center gap-1"><Check className="w-2.5 h-2.5 text-green-500 shrink-0" />CPF informado</li>
                          <li className="flex items-center gap-1"><Check className="w-2.5 h-2.5 text-green-500 shrink-0" />Pedido atinge mínimo</li>
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filteredCustomers.map((c, i) => {
                      const tier = calculateTier(c.lifetime_points);
                      const tierInfo = getTierInfo(tier);
                      const TierIcon = tierInfo.icon;
                      return (
                        <div key={c.id} onClick={() => openCustomerDetail(c)}
                          className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 cursor-pointer transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold shrink-0">{i + 1}</div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <p className="text-[11px] font-medium truncate">{c.customer_name}</p>
                                {settings?.tiers_enabled && (
                                  <span className={`inline-flex items-center gap-0.5 text-[8px] font-semibold h-3.5 px-1.5 rounded-full ${tierInfo.badgeBg} shadow-sm`}>
                                    <TierIcon className="w-2 h-2" />{tierInfo.label}
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-muted-foreground">{c.customer_phone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")}</p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-[11px] font-bold text-primary">{c.total_points} pts</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="history">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground">{filteredTransactions.length} transações</p>
                  <Select value={historyPeriodFilter} onValueChange={setHistoryPeriodFilter}>
                    <SelectTrigger className="w-[130px] h-7 text-[11px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7days">Últimos 7 dias</SelectItem>
                      <SelectItem value="30days">Últimos 30 dias</SelectItem>
                      <SelectItem value="all">Todos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {filteredTransactions.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground"><History className="w-6 h-6 mx-auto mb-1 opacity-30" /><p className="text-[11px]">Nenhuma transação</p></div>
                ) : filteredTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                    <div className="flex items-center gap-2">
                      {getTransactionIcon(tx.type)}
                      <div>
                        <p className="text-[11px]">{tx.description || tx.type}</p>
                        <p className="text-[9px] text-muted-foreground">{format(new Date(tx.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-bold ${tx.points > 0 ? "text-green-500" : "text-red-500"}`}>
                      {tx.points > 0 ? "+" : ""}{tx.points} pts
                    </span>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
