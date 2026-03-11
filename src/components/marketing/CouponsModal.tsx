/**
 * CouponsModal — Coupon management with inline form (no nested modal).
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Edit, Trash2, TicketPercent, MoreVertical, Copy, Check, ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

interface Props { storeId: string }

interface Coupon {
  id: string; code: string; description: string | null;
  discount_type: string; discount_value: number;
  min_order_value: number | null; max_uses: number | null;
  max_uses_per_customer: number | null; uses_count: number;
  is_active: boolean; valid_from: string | null; valid_until: string | null;
  created_at: string;
}

async function fetchCoupons(storeId: string) {
  const { data, error } = await supabase.from("coupons").select("*").eq("store_id", storeId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as Coupon[];
}

export function CouponsModal({ storeId }: Props) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderValue, setMinOrderValue] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [maxUsesPerCustomer, setMaxUsesPerCustomer] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [isActive, setIsActive] = useState(true);

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ["coupons", storeId],
    queryFn: () => fetchCoupons(storeId),
    enabled: !!storeId,
  });

  const resetForm = () => {
    setCode(""); setDescription(""); setDiscountType("percentage");
    setDiscountValue(""); setMinOrderValue(""); setMaxUses("");
    setMaxUsesPerCustomer(""); setValidFrom(""); setValidUntil("");
    setIsActive(true); setEditingCoupon(null); setShowForm(false);
  };

  const openEdit = (c: Coupon) => {
    setEditingCoupon(c); setCode(c.code); setDescription(c.description || "");
    setDiscountType(c.discount_type || "percentage"); setDiscountValue(String(c.discount_value));
    setMinOrderValue(c.min_order_value ? String(c.min_order_value) : "");
    setMaxUses(c.max_uses ? String(c.max_uses) : "");
    setMaxUsesPerCustomer(c.max_uses_per_customer ? String(c.max_uses_per_customer) : "");
    setValidFrom(c.valid_from ? c.valid_from.split("T")[0] : "");
    setValidUntil(c.valid_until ? c.valid_until.split("T")[0] : "");
    setIsActive(c.is_active); setShowForm(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        store_id: storeId, code: code.toUpperCase().trim(), description: description || null,
        discount_type: discountType, discount_value: parseFloat(discountValue),
        min_order_value: minOrderValue ? parseFloat(minOrderValue) : null,
        max_uses: maxUses ? parseInt(maxUses) : null,
        max_uses_per_customer: maxUsesPerCustomer ? parseInt(maxUsesPerCustomer) : null,
        valid_from: validFrom || null, valid_until: validUntil || null, is_active: isActive,
      };
      if (editingCoupon) {
        const { error } = await supabase.from("coupons").update(payload).eq("id", editingCoupon.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("coupons").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["coupons", storeId] }); toast.success(editingCoupon ? "Cupom atualizado!" : "Cupom criado!"); resetForm(); },
    onError: (e: any) => toast.error(e.message || "Erro ao salvar"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("coupons").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["coupons", storeId] }); toast.success("Cupom excluído!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao excluir"),
  });

  const copyCode = (c: Coupon) => {
    navigator.clipboard.writeText(c.code);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Código copiado!");
  };

  if (isLoading) {
    return <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>;
  }

  // ── Inline Form (replaces nested dialog) ──
  if (showForm) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border/40">
          <Button variant="ghost" size="sm" onClick={resetForm} className="h-7 w-7 p-0">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <p className="text-sm font-semibold">{editingCoupon ? "Editar Cupom" : "Novo Cupom"}</p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">Código *</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="PROMO10" className="font-mono uppercase h-8 text-sm" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Descrição</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descrição do cupom" rows={2} className="text-xs resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Tipo</Label>
              <Select value={discountType} onValueChange={setDiscountType}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                  <SelectItem value="fixed">Valor fixo (R$)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Valor *</Label>
              <Input type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder={discountType === "percentage" ? "10" : "5.00"} className="h-8 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Pedido mín. (R$)</Label>
              <Input type="number" value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} placeholder="0" className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Limite de usos</Label>
              <Input type="number" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Ilimitado" className="h-8 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Válido de</Label>
              <Input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Válido até</Label>
              <Input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="h-8 text-xs" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={isActive} onCheckedChange={setIsActive} />
            <Label className="text-xs">Ativo</Label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={resetForm} className="h-8 text-xs">Cancelar</Button>
          <Button size="sm" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !code || !discountValue} className="h-8 text-xs">
            {saveMutation.isPending ? "Salvando..." : editingCoupon ? "Salvar" : "Criar"}
          </Button>
        </div>
      </div>
    );
  }

  // ── List View ──
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{coupons.length} cupom(ns)</p>
        <Button size="sm" variant="outline" onClick={() => { resetForm(); setShowForm(true); }} className="gap-1.5 h-7 text-[11px]">
          <Plus className="w-3 h-3" /> Novo Cupom
        </Button>
      </div>

      <div className="space-y-1.5">
        {coupons.map((c) => (
          <div key={c.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-border/60 bg-card">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <TicketPercent className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[11px]">{c.code}</span>
                  <button onClick={() => copyCode(c)} className="text-muted-foreground hover:text-foreground">
                    {copiedId === c.id ? <Check className="w-2.5 h-2.5 text-green-500" /> : <Copy className="w-2.5 h-2.5" />}
                  </button>
                  <Badge variant={c.is_active ? "default" : "secondary"} className="text-[9px] px-1.5 py-0 h-4">
                    {c.is_active ? "Ativo" : "Off"}
                  </Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  {c.discount_type === "percentage" ? `${c.discount_value}% off` : `R$ ${c.discount_value.toFixed(2)} off`}
                  {c.uses_count > 0 && ` · ${c.uses_count} uso(s)`}
                </p>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreVertical className="w-3.5 h-3.5" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => openEdit(c)}><Edit className="w-3.5 h-3.5 mr-2" /> Editar</DropdownMenuItem>
                <DropdownMenuItem onClick={() => deleteMutation.mutate(c.id)} className="text-destructive"><Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
        {coupons.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-xs">Nenhum cupom criado ainda</div>
        )}
      </div>
    </div>
  );
}
