/**
 * PromotionsManager — Admin CRUD for store promotions.
 * Rendered inside the Marketing/Integração hub modal.
 */
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Eye, EyeOff, GripVertical, Percent, Calendar, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageUpload } from "@/components/ui/image-upload";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { cn } from "@/shared/lib/utils";

interface Promotion {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  original_price: number | null;
  promotional_price: number | null;
  badge_text: string | null;
  linked_product_id: string | null;
  linked_category_id: string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  display_order: number;
  is_featured: boolean;
  created_at: string;
}

interface PromotionsManagerProps {
  storeId: string;
}

type ViewMode = "list" | "form";

const emptyForm = {
  title: "",
  description: "",
  image_url: "",
  original_price: "",
  promotional_price: "",
  badge_text: "",
  is_active: true,
  starts_at: "",
  ends_at: "",
  is_featured: false,
  display_order: 0,
};

function getPromotionStatus(promo: Promotion): { label: string; variant: "default" | "secondary" | "destructive" | "outline" } {
  if (!promo.is_active) return { label: "Inativa", variant: "secondary" };
  const now = new Date();
  if (promo.starts_at && new Date(promo.starts_at) > now) return { label: "Agendada", variant: "outline" };
  if (promo.ends_at && new Date(promo.ends_at) < now) return { label: "Expirada", variant: "destructive" };
  return { label: "Ativa", variant: "default" };
}

export function PromotionsManager({ storeId }: PromotionsManagerProps) {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchPromotions = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("store_promotions")
      .select("*")
      .eq("store_id", storeId)
      .order("display_order")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Erro ao carregar promoções");
      console.error(error);
    }
    setPromotions((data as Promotion[]) || []);
    setLoading(false);
  }, [storeId]);

  useEffect(() => { fetchPromotions(); }, [fetchPromotions]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, display_order: promotions.length });
    setView("form");
  };

  const openEdit = (promo: Promotion) => {
    setEditingId(promo.id);
    setForm({
      title: promo.title,
      description: promo.description || "",
      image_url: promo.image_url,
      original_price: promo.original_price?.toString() || "",
      promotional_price: promo.promotional_price?.toString() || "",
      badge_text: promo.badge_text || "",
      is_active: promo.is_active,
      starts_at: promo.starts_at ? promo.starts_at.slice(0, 16) : "",
      ends_at: promo.ends_at ? promo.ends_at.slice(0, 16) : "",
      is_featured: promo.is_featured,
      display_order: promo.display_order,
    });
    setView("form");
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Título é obrigatório"); return; }
    if (!form.image_url) { toast.error("Imagem é obrigatória"); return; }

    setSaving(true);
    const payload = {
      store_id: storeId,
      title: form.title.trim(),
      description: form.description.trim() || null,
      image_url: form.image_url,
      original_price: form.original_price ? parseFloat(form.original_price) : null,
      promotional_price: form.promotional_price ? parseFloat(form.promotional_price) : null,
      badge_text: form.badge_text.trim() || null,
      is_active: form.is_active,
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      is_featured: form.is_featured,
      display_order: form.display_order,
    };

    let error;
    if (editingId) {
      ({ error } = await supabase.from("store_promotions").update(payload).eq("id", editingId));
    } else {
      ({ error } = await supabase.from("store_promotions").insert(payload));
    }

    if (error) {
      toast.error("Erro ao salvar promoção");
      console.error(error);
    } else {
      toast.success(editingId ? "Promoção atualizada" : "Promoção criada");
      setView("list");
      fetchPromotions();
    }
    setSaving(false);
  };

  const toggleActive = async (promo: Promotion) => {
    const { error } = await supabase
      .from("store_promotions")
      .update({ is_active: !promo.is_active })
      .eq("id", promo.id);
    if (error) toast.error("Erro ao atualizar status");
    else fetchPromotions();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir esta promoção?")) return;
    const { error } = await supabase.from("store_promotions").delete().eq("id", id);
    if (error) toast.error("Erro ao excluir");
    else {
      toast.success("Promoção excluída");
      fetchPromotions();
    }
  };

  // ─── Form View ───
  if (view === "form") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">
            {editingId ? "Editar Promoção" : "Nova Promoção"}
          </h3>
          <Button variant="ghost" size="sm" onClick={() => setView("list")}>
            Cancelar
          </Button>
        </div>

        {/* Image */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Imagem de capa *</Label>
          <ImageUpload
            value={form.image_url}
            onChange={(url) => setForm({ ...form, image_url: url || "" })}
            bucket="store-assets"
            folder={storeId}
            aspectRatio="square"
            placeholder="Imagem da promoção"
          />
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Título *</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ex: Combo do Dia"
            maxLength={100}
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Descrição curta</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Ex: 2 hambúrgueres + batata + refrigerante"
            maxLength={200}
            rows={2}
          />
        </div>

        {/* Prices */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Preço original</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={form.original_price}
              onChange={(e) => setForm({ ...form, original_price: e.target.value })}
              placeholder="R$ 29,90"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Preço promocional</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={form.promotional_price}
              onChange={(e) => setForm({ ...form, promotional_price: e.target.value })}
              placeholder="R$ 19,90"
            />
          </div>
        </div>

        {/* Badge text */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Selo promocional</Label>
          <Input
            value={form.badge_text}
            onChange={(e) => setForm({ ...form, badge_text: e.target.value })}
            placeholder="Ex: Só hoje, Mais pedido, -30%"
            maxLength={30}
          />
        </div>

        {/* Schedule */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Início da vigência</Label>
            <Input
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Fim da vigência</Label>
            <Input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Switch checked={form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
            <Label className="text-xs">Ativa</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.is_featured} onCheckedChange={(c) => setForm({ ...form, is_featured: c })} />
            <Label className="text-xs">Destaque</Label>
          </div>
        </div>

        {/* Preview */}
        {form.image_url && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Preview do card</Label>
            <div className="rounded-xl border border-border overflow-hidden bg-card max-w-xs">
              <div className="relative aspect-[16/9] bg-muted">
                <OptimizedImage src={form.image_url} alt={form.title} aspectRatio="auto" className="w-full h-full object-cover" />
                {form.badge_text && (
                  <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {form.badge_text}
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="font-bold text-sm text-foreground">{form.title || "Título"}</p>
                {form.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{form.description}</p>}
                {(form.original_price || form.promotional_price) && (
                  <div className="flex items-center gap-2 mt-1.5">
                    {form.original_price && form.promotional_price && (
                      <span className="text-xs text-muted-foreground line-through">R$ {parseFloat(form.original_price).toFixed(2)}</span>
                    )}
                    <span className="text-sm font-bold text-primary">
                      R$ {(form.promotional_price ? parseFloat(form.promotional_price) : form.original_price ? parseFloat(form.original_price) : 0).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Save */}
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar promoção"}
        </Button>
      </div>
    );
  }

  // ─── List View ───
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground">Promoções</h3>
          <p className="text-[10px] text-muted-foreground mt-0.5">Gerencie promoções exibidas no cardápio</p>
        </div>
        <Button size="sm" onClick={openCreate} className="gap-1.5 text-xs">
          <Plus className="w-3.5 h-3.5" />
          Nova
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : promotions.length === 0 ? (
        <div className="text-center py-8">
          <Percent className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">Nenhuma promoção</p>
          <p className="text-xs text-muted-foreground mt-1">Crie sua primeira promoção para atrair mais clientes.</p>
          <Button size="sm" onClick={openCreate} className="mt-3 gap-1.5 text-xs">
            <Plus className="w-3.5 h-3.5" />
            Criar promoção
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {promotions.map((promo) => {
            const status = getPromotionStatus(promo);
            return (
              <Card
                key={promo.id}
                className="flex items-center gap-3 p-2.5 border-border/60 hover:border-primary/30 transition-colors"
              >
                {/* Image */}
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  <OptimizedImage src={promo.image_url} alt={promo.title} aspectRatio="auto" className="w-full h-full object-cover" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-foreground truncate">{promo.title}</p>
                    <Badge variant={status.variant} className="text-[8px] px-1.5 py-0 h-4 shrink-0">
                      {status.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {promo.original_price && promo.promotional_price && (
                      <span className="text-[10px] text-muted-foreground line-through">
                        R$ {promo.original_price.toFixed(2)}
                      </span>
                    )}
                    {(promo.promotional_price || promo.original_price) && (
                      <span className="text-[10px] font-bold text-primary">
                        R$ {(promo.promotional_price || promo.original_price)!.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleActive(promo)}>
                    {promo.is_active ? <Eye className="w-3.5 h-3.5 text-muted-foreground" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(promo)}>
                    <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(promo.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
