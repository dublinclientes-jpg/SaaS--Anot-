/**
 * FlowStepsManager - Professional pipeline-style flow step configurator
 * 
 * Visual horizontal pipeline showing the customer journey with:
 * - Real-time data counters (e.g., "Bordas • 3 opções")
 * - Auto-sync with category configuration
 * - Drag-and-drop reordering
 * - Enable/disable toggles
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Settings2, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import { toast } from "sonner";
import { useIsMobile } from "@/shared/hooks/use-mobile";

// ============ Types ============

interface FlowStep {
  id: string;
  step_order: number;
  step_type: string;
  step_label: string | null;
  option_group_id: string | null;
  is_required: boolean;
  is_enabled: boolean;
  skip_if_single: boolean;
}

interface FlowStepsManagerProps {
  storeId: string;
  categoryId: string;
  categoryType: "pizza" | "standard" | "beverage";
}

// Step type definitions with icons and labels
const STEP_TYPE_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  size: { icon: "📏", label: "Tamanho", color: "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400" },
  flavors: { icon: "🍕", label: "Sabores", color: "bg-orange-500/10 border-orange-500/30 text-orange-700 dark:text-orange-400" },
  edge: { icon: "🧀", label: "Borda", color: "bg-yellow-500/10 border-yellow-500/30 text-yellow-700 dark:text-yellow-400" },
  dough: { icon: "🥖", label: "Massa", color: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400" },
  options: { icon: "⚙️", label: "Opções", color: "bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-400" },
  additionals: { icon: "➕", label: "Adicionais", color: "bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400" },
  upsell: { icon: "🥤", label: "Upsell", color: "bg-pink-500/10 border-pink-500/30 text-pink-700 dark:text-pink-400" },
  notes: { icon: "📝", label: "Observações", color: "bg-muted border-border text-muted-foreground" },
};

// ============ Pipeline Step Card ============

interface PipelineStepCardProps {
  step: FlowStep;
  itemCount?: number;
  onToggle: (stepId: string, enabled: boolean) => void;
  isLast: boolean;
  isMobile: boolean;
}

function PipelineStepCard({ step, itemCount, onToggle, isLast, isMobile }: PipelineStepCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const config = STEP_TYPE_CONFIG[step.step_type] || { 
    icon: "❓", 
    label: step.step_label || step.step_type, 
    color: "bg-muted border-border text-muted-foreground" 
  };

  const isAlwaysOn = step.step_type === "flavors";

  return (
    <div className={cn("flex items-center", isMobile ? "w-full" : "flex-shrink-0")} ref={setNodeRef} style={style}>
      <div
        className={cn(
          "relative border rounded-xl transition-all",
          isMobile ? "w-full p-3" : "w-[140px] p-3",
          isDragging 
            ? "shadow-lg scale-105 z-50 ring-2 ring-primary bg-card" 
            : step.is_enabled 
              ? cn(config.color, "shadow-sm")
              : "bg-muted/30 border-dashed border-border/50 opacity-50"
        )}
      >
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="absolute top-1 right-1 p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-grab active:cursor-grabbing touch-none"
        >
          <GripVertical className="w-3 h-3 text-muted-foreground" />
        </button>

        <div className={cn("flex items-center gap-2", isMobile ? "flex-row" : "flex-col text-center")}>
          {/* Icon */}
          <span className={cn("text-xl", isMobile ? "" : "text-2xl")}>{config.icon}</span>
          
          <div className={cn(isMobile ? "flex-1 min-w-0" : "")}>
            {/* Label */}
            <p className={cn(
              "font-semibold text-foreground leading-tight",
              isMobile ? "text-sm" : "text-xs"
            )}>
              {step.step_label || config.label}
            </p>
            
            {/* Item count badge */}
            {step.is_enabled && itemCount !== undefined && itemCount > 0 && (
              <p className={cn(
                "text-muted-foreground mt-0.5",
                isMobile ? "text-xs" : "text-[10px]"
              )}>
                {itemCount} {itemCount === 1 ? "opção" : "opções"}
              </p>
            )}
            
            {/* Required badge */}
            {step.is_required && step.is_enabled && (
              <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4 mt-1">
                Obrigatório
              </Badge>
            )}
          </div>
          
          {/* Toggle */}
          <div className={cn(isMobile ? "" : "mt-1")}>
            <Switch
              checked={step.is_enabled}
              onCheckedChange={(checked) => onToggle(step.id, checked)}
              disabled={isAlwaysOn}
              className="scale-75"
            />
          </div>
        </div>
      </div>

      {/* Arrow connector */}
      {!isLast && (
        <div className={cn(
          "flex items-center justify-center text-muted-foreground/40",
          isMobile ? "py-1 rotate-90 mx-auto" : "px-1"
        )}>
          {isMobile ? (
            <ChevronRight className="w-4 h-4 rotate-90" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
        </div>
      )}
    </div>
  );
}

// ============ Main Component ============

export default function FlowStepsManager({ storeId, categoryId, categoryType }: FlowStepsManagerProps) {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [localSteps, setLocalSteps] = useState<FlowStep[]>([]);
  

  // Sensors for drag-and-drop
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Fetch existing flow configuration
  const { data: existingSteps = [], isLoading } = useQuery({
    queryKey: ["flow-steps", categoryId, storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("flow_configurations")
        .select("*")
        .eq("category_id", categoryId)
        .eq("store_id", storeId)
        .order("step_order");

      if (error) throw error;
      return (data || []) as FlowStep[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch real-time counts for each step type
  const { data: stepCounts = {} } = useQuery({
    queryKey: ["flow-step-counts", categoryId, storeId],
    queryFn: async () => {
      const counts: Record<string, number> = {};

      // Parallel queries for all relevant tables
      const [edgesRes, doughsRes, extrasRes, sizesRes, upsellsRes, optionGroupsRes] = await Promise.all([
        supabase.from("pizza_edges").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true),
        supabase.from("pizza_doughs").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true),
        supabase.from("category_option_groups").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true),
        categoryType === "pizza"
          ? supabase.from("pizza_sizes").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true)
          : supabase.from("standard_sizes").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true),
        supabase.from("upsell_modals").select("id", { count: "exact", head: true }).eq("trigger_category_id", categoryId).eq("is_active", true).not("modal_type", "in", '("edge","dough","additional")'),
        supabase.from("category_option_groups").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true).eq("is_primary", false),
      ]);

      counts["edge"] = edgesRes.count || 0;
      counts["dough"] = doughsRes.count || 0;
      counts["options"] = extrasRes.count || 0;
      counts["additionals"] = optionGroupsRes.count || 0;
      counts["size"] = sizesRes.count || 0;
      counts["upsell"] = upsellsRes.count || 0;

      // For flavors, count from pizza_flavors
      if (categoryType === "pizza") {
        const { count } = await supabase.from("pizza_flavors").select("id", { count: "exact", head: true }).eq("category_id", categoryId).eq("is_active", true);
        counts["flavors"] = count || 0;
      }

      return counts;
    },
    staleTime: 30 * 1000, // Refresh every 30s
  });

  // Fetch available upsell modals for this category
  const { data: upsellModals = [] } = useQuery({
    queryKey: ["category-upsells-admin", categoryId, storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("upsell_modals")
        .select("id, name, title, modal_type")
        .eq("store_id", storeId)
        .eq("trigger_category_id", categoryId)
        .eq("is_active", true)
        .not("modal_type", "in", '("edge","dough","additional")')
        .order("display_order");

      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Generate default steps if none exist
  const defaultSteps = useMemo((): FlowStep[] => {
    const steps: FlowStep[] = [];
    let order = 1;

    if (categoryType === "pizza") {
      steps.push(
        { id: `default-flavors`, step_order: order++, step_type: "flavors", step_label: "Sabores", option_group_id: null, is_required: true, is_enabled: true, skip_if_single: false },
        { id: `default-edge`, step_order: order++, step_type: "edge", step_label: "Borda", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: true },
        { id: `default-dough`, step_order: order++, step_type: "dough", step_label: "Massa", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: true },
        { id: `default-additionals`, step_order: order++, step_type: "additionals", step_label: "Adicionais", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: false },
      );
    } else {
      steps.push(
        { id: `default-options`, step_order: order++, step_type: "options", step_label: "Opções", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: false },
        { id: `default-additionals`, step_order: order++, step_type: "additionals", step_label: "Adicionais", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: false },
      );
    }

    // Add upsells
    upsellModals.forEach(modal => {
      steps.push({
        id: `default-upsell-${modal.id}`,
        step_order: order++,
        step_type: "upsell",
        step_label: modal.title,
        option_group_id: modal.id,
        is_required: false,
        is_enabled: true,
        skip_if_single: false,
      });
    });

    // Always add notes at the end
    steps.push(
      { id: `default-notes`, step_order: order++, step_type: "notes", step_label: "Observações", option_group_id: null, is_required: false, is_enabled: true, skip_if_single: false },
    );

    return steps;
  }, [categoryType, upsellModals]);

  // Initialize local state
  useEffect(() => {
    if (existingSteps.length > 0) {
      setLocalSteps(existingSteps);
    } else {
      setLocalSteps(defaultSteps);
    }
  }, [existingSteps, defaultSteps]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (steps: FlowStep[]) => {
      await supabase
        .from("flow_configurations")
        .delete()
        .eq("category_id", categoryId)
        .eq("store_id", storeId);

      const stepsToInsert = steps.map((step, index) => ({
        store_id: storeId,
        category_id: categoryId,
        step_order: index + 1,
        step_type: step.step_type,
        step_label: step.step_label,
        option_group_id: step.option_group_id,
        is_required: step.is_required,
        is_enabled: step.is_enabled,
        skip_if_single: step.skip_if_single,
      }));

      const { error } = await supabase
        .from("flow_configurations")
        .insert(stepsToInsert);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Fluxo salvo com sucesso!");
      
      queryClient.invalidateQueries({ queryKey: ["flow-steps", categoryId] });
      queryClient.invalidateQueries({ queryKey: ["flow-config", categoryId] });
    },
    onError: (error) => {
      console.error("Error saving flow:", error);
      toast.error("Erro ao salvar fluxo");
    },
  });

  // Auto-save helper
  const autoSave = useCallback((steps: FlowStep[]) => {
    saveMutation.mutate(steps);
  }, [saveMutation]);

  // Handlers
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setLocalSteps(prev => {
        const oldIndex = prev.findIndex(s => s.id === active.id);
        const newIndex = prev.findIndex(s => s.id === over.id);
        const updated = arrayMove(prev, oldIndex, newIndex);
        setTimeout(() => autoSave(updated), 0);
        return updated;
      });
    }
  }, [autoSave]);

  const handleToggle = useCallback((stepId: string, enabled: boolean) => {
    setLocalSteps(prev => {
      const updated = prev.map(s => s.id === stepId ? { ...s, is_enabled: enabled } : s);
      setTimeout(() => autoSave(updated), 0);
      return updated;
    });
  }, [autoSave]);

  // Count enabled steps
  const enabledCount = localSteps.filter(s => s.is_enabled).length;
  const totalCount = localSteps.length;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings2 className="w-4 h-4" />
            Jornada do Cliente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings2 className="w-4 h-4" />
              Jornada do Cliente
            </CardTitle>
            <CardDescription className="mt-1">
              {enabledCount} de {totalCount} etapas ativas • Arraste para reordenar
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            {categoryType === "pizza" ? "🍕 Pizza" : categoryType === "beverage" ? "🥤 Bebidas" : "🍔 Standard"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pipeline visualization */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={localSteps.map(s => s.id)}
            strategy={isMobile ? verticalListSortingStrategy : horizontalListSortingStrategy}
          >
            <div className={cn(
              isMobile
                ? "flex flex-col items-center gap-1"
                : "flex items-center gap-0 overflow-x-auto pb-2 scrollbar-thin"
            )}>
              {/* Start node */}
              <div className={cn(
                "flex-shrink-0 flex items-center justify-center rounded-full bg-primary/10 border border-primary/30",
                isMobile ? "w-8 h-8 mb-1" : "w-9 h-9"
              )}>
                <span className="text-xs font-bold text-primary">▶</span>
              </div>
              
              {!isMobile && (
                <div className="px-1 text-muted-foreground/40">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
              {isMobile && (
                <div className="py-0.5 text-muted-foreground/40">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              )}

              {localSteps.map((step, index) => (
                <PipelineStepCard
                  key={step.id}
                  step={step}
                  itemCount={stepCounts[step.step_type]}
                  onToggle={handleToggle}
                  isLast={index === localSteps.length - 1}
                  isMobile={isMobile}
                />
              ))}

              {/* End node - Cart */}
              {!isMobile && (
                <div className="px-1 text-muted-foreground/40">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
              {isMobile && (
                <div className="py-0.5 text-muted-foreground/40">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              )}
              <div className={cn(
                "flex-shrink-0 flex items-center justify-center rounded-full bg-primary/10 border border-primary/30",
                isMobile ? "w-8 h-8 mt-1" : "w-9 h-9"
              )}>
                <span className="text-sm">🛒</span>
              </div>
            </div>
          </SortableContext>
        </DndContext>

        {/* Empty upsells info */}
        {!localSteps.some(s => s.step_type === "upsell") && (
          <p className="text-xs text-muted-foreground text-center py-2 border border-dashed border-border rounded-lg">
            Configure modais de venda (bebidas, combos) na seção "Modais de Venda" para incluí-los no fluxo.
          </p>
        )}

        {/* Auto-save indicator */}
        {saveMutation.isPending && (
          <p className="text-xs text-muted-foreground text-center animate-pulse">
            Salvando...
          </p>
        )}
      </CardContent>
    </Card>
  );
}
