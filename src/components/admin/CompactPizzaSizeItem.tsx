import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/shared/lib/utils";
import { Minus, Plus, Trash2, GripVertical, ImagePlus, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface PizzaSize {
  id: string;
  image: string | null;
  name: string;
  description: string;
  slices: number;
  flavors: number;
  priceModel: "sum" | "average" | "highest";
  isOut: boolean;
  basePrice: number;
  isFeatured?: boolean;
  featuredLabel?: string;
}

interface CompactPizzaSizeItemProps {
  size: PizzaSize;
  onUpdate: (id: string, field: keyof PizzaSize, value: any) => void;
  onIncrement: (id: string, field: "slices" | "flavors") => void;
  onDecrement: (id: string, field: "slices" | "flavors") => void;
  onRemove: (id: string) => void;
  canRemove: boolean;
}

export function CompactPizzaSizeItem({
  size,
  onUpdate,
  onIncrement,
  onDecrement,
  onRemove,
  canRemove,
}: CompactPizzaSizeItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: size.id });

  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    const value = parseInt(raw || '0') / 100;
    onUpdate(size.id, "basePrice", value);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Apenas imagens são permitidas");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem muito grande. Máximo 5MB");
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `pizza-sizes/${Date.now()}-${crypto.randomUUID()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file, { contentType: file.type });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("product-images")
        .getPublicUrl(fileName);

      onUpdate(size.id, "image", urlData.publicUrl);
      toast.success("Imagem enviada!");
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Erro ao enviar imagem");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "bg-card border border-border rounded-lg p-3 transition-all",
        isDragging && "opacity-50 shadow-lg z-50 ring-2 ring-primary"
      )}
    >
      {/* Row 1: Drag + Image + Nome + Ativo + Remove */}
      <div className="flex items-center gap-3">
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground cursor-grab hover:text-foreground active:cursor-grabbing touch-none flex-shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {/* Image Upload */}
        <div className="flex-shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <div
            className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-colors relative"
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : size.image ? (
              <img src={size.image} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImagePlus className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
        </div>

        {/* Nome */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <Input
            value={size.name}
            onChange={(e) => onUpdate(size.id, "name", e.target.value)}
            placeholder="Nome do tamanho"
            className="h-9 text-sm border-border bg-background"
          />
          <Textarea
            value={size.description}
            onChange={(e) => onUpdate(size.id, "description", e.target.value)}
            placeholder="Descrição (opcional)"
            className="text-xs border-border bg-background min-h-[32px] h-8 py-1.5 resize-none"
            rows={1}
          />
        </div>

        {/* Ativo */}
        <div className="flex-shrink-0">
          <Switch
            checked={!size.isOut}
            onCheckedChange={(v) => onUpdate(size.id, "isOut", !v)}
            className="data-[state=checked]:bg-green-500 scale-90"
          />
        </div>

        {/* Remove */}
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(size.id)}
            className="p-1.5 text-destructive hover:bg-destructive/10 rounded flex-shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Row 2: Featured toggle */}
      <div className="flex items-center gap-2 mt-2 ml-[68px]">
        <button
          type="button"
          onClick={() => onUpdate(size.id, "isFeatured", !size.isFeatured)}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors border",
            size.isFeatured
              ? "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800"
              : "bg-muted text-muted-foreground border-border hover:border-amber-300"
          )}
        >
          <Star className={cn("w-3 h-3", size.isFeatured && "fill-amber-500")} />
          {size.isFeatured ? "Destaque" : "Destacar"}
        </button>
        {size.isFeatured && (
          <Input
            value={size.featuredLabel || "Destaque"}
            onChange={(e) => onUpdate(size.id, "featuredLabel", e.target.value)}
            placeholder="Título do destaque"
            className="h-7 text-xs w-40 border-border bg-background"
          />
        )}
      </div>

      {/* Row 2: Preço + Fatias + Sabores + Precificação */}
      <div className="flex items-center gap-3 mt-2 ml-[68px] flex-wrap">
        {/* Preço Base */}
        <div className="w-28 flex-shrink-0">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>
            <Input
              type="text"
              inputMode="decimal"
              value={formatCurrency(size.basePrice)}
              onChange={handlePriceChange}
              placeholder="0,00"
              className="h-9 text-sm border-border bg-background pl-8 text-right font-medium"
            />
          </div>
        </div>

        {/* Fatias */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className="text-xs text-muted-foreground">Fatias</span>
          <div className="flex items-center h-8 border border-border rounded bg-background">
            <button 
              type="button"
              onClick={() => onDecrement(size.id, "slices")}
              disabled={size.slices <= 1}
              className="px-1.5 h-full text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-6 text-center text-xs">{size.slices}</span>
            <button 
              type="button"
              onClick={() => onIncrement(size.id, "slices")}
              className="px-1.5 h-full text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Sabores */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className="text-xs text-muted-foreground">Sabores</span>
          <div className="flex items-center h-8 border border-border rounded bg-background">
            <button 
              type="button"
              onClick={() => onDecrement(size.id, "flavors")}
              disabled={size.flavors <= 1}
              className="px-1.5 h-full text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-6 text-center text-xs">{size.flavors}</span>
            <button 
              type="button"
              onClick={() => onIncrement(size.id, "flavors")}
              className="px-1.5 h-full text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Precificação */}
        <div className="w-28 flex-shrink-0">
          <Select 
            value={size.priceModel} 
            onValueChange={(v) => onUpdate(size.id, "priceModel", v)}
          >
            <SelectTrigger className="h-8 text-xs border-border bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border border-border">
              <SelectItem value="sum" className="text-xs">Somatório</SelectItem>
              <SelectItem value="average" className="text-xs">Média</SelectItem>
              <SelectItem value="highest" className="text-xs">Maior Valor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
