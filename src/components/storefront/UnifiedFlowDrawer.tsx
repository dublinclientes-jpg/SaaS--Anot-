/**
 * UnifiedFlowDrawer - Single drawer that handles ALL product selection flows
 * 
 * Reads flow steps from flow_configurations table and dynamically renders:
 * - Size selection (pizza)
 * - Flavor selection (pizza)
 * - Edge selection (pizza/optional)
 * - Dough selection (pizza/optional)
 * - Option groups (standard products)
 * - Additionals (any category)
 * - External upsells (beverages, combos, etc.)
 * - Notes
 * 
 * This replaces PizzaFlowDrawer, StandardFlowDrawer, and DynamicUpsellModal
 */

import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/shared/lib/formatters";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, X, ChevronDown, Check, Plus, Minus, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";
import { useCart } from "@/contexts/CartContext";
import { SrPizzaButton } from "./SrPizzaButton";

// ============ Types ============

interface FlowConfig {
  id: string;
  step_order: number;
  step_type: string; // "size" | "flavors" | "edge" | "dough" | "options" | "additionals" | "upsell" | "notes"
  step_label: string | null;
  option_group_id: string | null;
  is_required: boolean;
  is_enabled: boolean;
  skip_if_single: boolean;
}

interface UnifiedFlowDrawerProps {
  open: boolean;
  onClose: () => void;
  storeId: string;
  categoryId: string;
  categoryName: string;
  categoryType: "pizza" | "standard" | "beverage";
  
  // For pizza categories - size is selected before opening drawer
  sizeId?: string;
  sizeName?: string;
  sizeImageUrl?: string | null;
  maxFlavors?: number;
  basePrice?: number;
  
  // For standard categories - product is selected before opening drawer
  product?: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    promotional_price: number | null;
    image_url: string | null;
  };
}

// Flow step data types
interface FlavorData {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  flavor_type: string;
  is_premium: boolean;
  price: number;
  surcharge: number;
}

interface EdgeData {
  id: string;
  name: string;
  price: number;
}

interface DoughData {
  id: string;
  name: string;
  description: string | null;
  price: number;
}

interface OptionGroupData {
  id: string;
  name: string;
  selection_type: "single" | "multiple";
  is_required: boolean;
  min_selections: number;
  max_selections: number | null;
  show_item_images: boolean;
  items: OptionItemData[];
}

interface OptionItemData {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number;
  promotional_price: number | null;
}

interface UpsellData {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  button_text: string | null;
  secondary_button_text: string | null;
  target_category_id: string | null;
  primary_redirect_category_id: string | null;
  secondary_redirect_category_id: string | null;
  products: ProductData[];
}

interface ProductData {
  id: string;
  name: string;
  price: number;
  promotional_price: number | null;
  image_url: string | null;
  category_name: string;
}

// Selection state
interface FlowSelections {
  flavors: { id: string; name: string; price: number; surcharge: number }[];
  edge: EdgeData | null;
  dough: DoughData | null;
  optionSelections: Record<string, { itemId: string; name: string; price: number; quantity: number }[]>;
  additionals: { id: string; name: string; price: number; quantity: number }[];
  upsellProducts: { id: string; name: string; price: number; quantity: number; category: string }[];
  notes: string;
}

// ============ Data Fetching ============

async function fetchFlowConfigurations(categoryId: string, storeId: string): Promise<FlowConfig[]> {
  const { data, error } = await supabase
    .from("flow_configurations")
    .select("*")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_enabled", true)
    .order("step_order");

  if (error) throw error;
  return (data || []) as FlowConfig[];
}

async function fetchFlavors(categoryId: string, sizeId: string): Promise<FlavorData[]> {
  const { data, error } = await supabase
    .from("pizza_flavors")
    .select(`
      id, name, description, image_url, flavor_type, is_premium,
      item_prices!inner(price, surcharge, is_available, size_id)
    `)
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .eq("item_prices.item_type", "flavor")
    .order("display_order");

  if (error) {
    // Fallback: fetch flavors and prices separately if join fails
    const { data: flavors, error: fErr } = await supabase
      .from("pizza_flavors")
      .select("id, name, description, image_url, flavor_type, is_premium")
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("display_order");
    if (fErr) throw fErr;
    const flavorIds = (flavors || []).map((f: any) => f.id);
    const { data: prices } = await supabase
      .from("item_prices")
      .select("item_id, price, surcharge, is_available")
      .in("item_id", flavorIds)
      .eq("size_id", sizeId)
      .eq("item_type", "flavor");
    const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p]));
    return (flavors || []).map((flavor: any) => {
      const pd = priceMap.get(flavor.id);
      return {
        id: flavor.id, name: flavor.name, description: flavor.description,
        image_url: flavor.image_url, flavor_type: flavor.flavor_type,
        is_premium: flavor.is_premium, price: pd?.price || 0, surcharge: pd?.surcharge || 0,
      };
    });
  }

  return (data || []).map((flavor: any) => {
    const priceData = flavor.item_prices?.find(
      (p: any) => p.size_id === sizeId && p.is_available !== false
    );
    return {
      id: flavor.id,
      name: flavor.name,
      description: flavor.description,
      image_url: flavor.image_url,
      flavor_type: flavor.flavor_type,
      is_premium: flavor.is_premium,
      price: priceData?.price || 0,
      surcharge: priceData?.surcharge || 0,
    };
  });
}

async function fetchEdges(categoryId: string, sizeId: string): Promise<EdgeData[]> {
  const { data: edges } = await supabase
    .from("pizza_edges")
    .select("id, name")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (!edges?.length) return [];
  const edgeIds = edges.map(e => e.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price")
    .in("item_id", edgeIds)
    .eq("size_id", sizeId)
    .eq("item_type", "edge")
    .eq("is_available", true);

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p.price || 0]));
  return edges
    .filter(e => priceMap.has(e.id))
    .map((edge: any) => ({
      id: edge.id,
      name: edge.name,
      price: priceMap.get(edge.id) || 0,
    }));
}

async function fetchDoughs(categoryId: string, sizeId: string): Promise<DoughData[]> {
  const { data: doughs } = await supabase
    .from("pizza_doughs")
    .select("id, name, description")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (!doughs?.length) return [];
  const doughIds = doughs.map(d => d.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price")
    .in("item_id", doughIds)
    .eq("size_id", sizeId)
    .eq("item_type", "dough")
    .eq("is_available", true);

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p.price || 0]));
  return doughs
    .filter(d => priceMap.has(d.id))
    .map((dough: any) => ({
      id: dough.id,
      name: dough.name,
      description: dough.description,
      price: priceMap.get(dough.id) || 0,
    }));
}

async function fetchOptionGroups(categoryId: string, storeId: string, itemId?: string | null): Promise<OptionGroupData[]> {
  const { data: groups, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name, selection_type, is_required, min_selections, max_selections, show_item_images")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (groupsError) throw groupsError;
  if (!groups || groups.length === 0) return [];

  // If an itemId is provided, check for per-item overrides (hidden groups)
  let hiddenGroupIds: Set<string> = new Set();
  if (itemId) {
    const { data: overrides } = await supabase
      .from("item_option_overrides")
      .select("option_group_id")
      .eq("item_id", itemId)
      .eq("store_id", storeId)
      .eq("is_hidden", true);

    if (overrides && overrides.length > 0) {
      hiddenGroupIds = new Set(overrides.map(o => o.option_group_id));
    }
  }

  // Filter out hidden groups
  const visibleGroups = groups.filter(g => !hiddenGroupIds.has(g.id));
  if (visibleGroups.length === 0) return [];

  const groupIds = visibleGroups.map(g => g.id);
  
  const { data: items, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, description, image_url, additional_price, promotional_price")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  return visibleGroups.map(g => ({
    ...g,
    items: (items || [])
      .filter(i => i.group_id === g.id)
      .map(i => ({
        id: i.id,
        name: i.name,
        description: i.description,
        image_url: i.image_url,
        price: i.additional_price || 0,
        promotional_price: i.promotional_price,
      })),
  })) as OptionGroupData[];
}

async function fetchCategoryUpsells(categoryId: string, storeId: string): Promise<UpsellData[]> {
  // Only fetch external upsells (drink, combo, custom) - not edge/dough/additionals
  const { data, error } = await supabase
    .from("upsell_modals")
    .select("*")
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId)
    .eq("is_active", true)
    .not("modal_type", "in", '("edge","dough","additional")')
    .order("display_order");

  if (error) throw error;
  if (!data || data.length === 0) return [];

  // Fetch products for each upsell
  const upsells: UpsellData[] = [];
  
  for (const modal of data) {
    let products: ProductData[] = [];
    
    if (modal.target_category_id) {
      const { data: prods } = await supabase
        .from("products")
        .select("id, name, price, promotional_price, image_url, category_id")
        .eq("category_id", modal.target_category_id)
        .eq("store_id", storeId)
        .eq("is_available", true)
        .order("is_featured", { ascending: false })
        .limit(modal.max_products || 6);
      
      if (prods) {
        const { data: cat } = await supabase
          .from("categories")
          .select("name")
          .eq("id", modal.target_category_id)
          .single();
        
        products = prods.map(p => ({
          id: p.id,
          name: p.name,
          price: p.price,
          promotional_price: p.promotional_price,
          image_url: p.image_url,
          category_name: cat?.name || "Produto",
        }));
      }
    }
    
    upsells.push({
      id: modal.id,
      title: modal.title,
      description: modal.description,
      icon: modal.icon,
      button_text: modal.button_text,
      secondary_button_text: modal.secondary_button_text,
      target_category_id: modal.target_category_id,
      primary_redirect_category_id: modal.primary_redirect_category_id,
      secondary_redirect_category_id: modal.secondary_redirect_category_id,
      products,
    });
  }

  return upsells;
}

// Fetch additionals (non-primary option groups, excluding borda/massa/tamanho/sabor)
async function fetchAdditionals(categoryId: string, storeId: string): Promise<OptionGroupData[]> {
  const EXCLUDED_GROUP_NAMES = [
    "borda", "bordas", "massa", "massas", "tamanho", "tamanhos", "sabor", "sabores"
  ];

  const { data: groups, error: groupsError } = await supabase
    .from("category_option_groups")
    .select("id, name, selection_type, is_required, min_selections, max_selections, show_item_images")
    .eq("category_id", categoryId)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .eq("is_primary", false)
    .order("display_order");

  if (groupsError) throw groupsError;
  if (!groups || groups.length === 0) return [];

  const filteredGroups = groups.filter(g =>
    !EXCLUDED_GROUP_NAMES.includes(g.name.toLowerCase().trim())
  );
  if (filteredGroups.length === 0) return [];

  const groupIds = filteredGroups.map(g => g.id);
  const { data: items, error: itemsError } = await supabase
    .from("category_option_items")
    .select("id, group_id, name, description, image_url, additional_price, promotional_price")
    .in("group_id", groupIds)
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("display_order");

  if (itemsError) throw itemsError;

  return filteredGroups.map(g => ({
    ...g,
    items: (items || [])
      .filter(i => i.group_id === g.id)
      .map(i => ({
        id: i.id,
        name: i.name,
        description: i.description,
        image_url: i.image_url,
        price: i.additional_price || 0,
        promotional_price: i.promotional_price,
      })),
  })) as OptionGroupData[];
}

// ============ Step Components ============

interface StepHeaderProps {
  icon: string;
  title: string;
  subtitle?: string;
}

const StepHeader = memo(function StepHeader({ icon, title, subtitle }: StepHeaderProps) {
  return (
    <div className="text-center mb-6">
      <span className="text-4xl mb-3 block">{icon}</span>
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
    </div>
  );
});

// Flavor selection step
interface FlavorStepProps {
  flavors: FlavorData[];
  selectedFlavors: FlowSelections["flavors"];
  maxFlavors: number;
  sizeName: string;
  sizeImageUrl?: string | null;
  onSelect: (flavor: FlavorData) => void;
}

const FlavorStep = memo(function FlavorStep({
  flavors,
  selectedFlavors,
  maxFlavors,
  sizeName,
  sizeImageUrl,
  onSelect,
}: FlavorStepProps) {
  const salgadasTradicionais = useMemo(() => flavors.filter(f => f.flavor_type === 'salgada' && !f.is_premium), [flavors]);
  const salgadasEspeciais = useMemo(() => flavors.filter(f => f.flavor_type === 'salgada' && f.is_premium), [flavors]);
  const docesTradicionais = useMemo(() => flavors.filter(f => f.flavor_type === 'doce' && !f.is_premium), [flavors]);
  const docesEspeciais = useMemo(() => flavors.filter(f => f.flavor_type === 'doce' && f.is_premium), [flavors]);

  const FlavorCard = ({ flavor, isSpecial }: { flavor: FlavorData; isSpecial?: boolean }) => {
    const isSelected = selectedFlavors.some(f => f.id === flavor.id);
    return (
      <div
        className={cn(
          "flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all w-full",
          isSelected ? "bg-muted/50 border-primary/50" : "bg-card border-border hover:border-muted-foreground/30"
        )}
      >
        <button onClick={() => onSelect(flavor)} className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1.5">
            <p className="font-medium text-[15px] text-foreground leading-snug">{flavor.name}</p>
            {isSpecial && <Star className="w-3.5 h-3.5 text-primary fill-primary flex-shrink-0" />}
          </div>
          {flavor.description && (
            <p className="text-xs text-muted-foreground leading-snug mt-0.5 line-clamp-2">{flavor.description}</p>
          )}
        </button>
        <button
          onClick={() => onSelect(flavor)}
          className={cn("w-6 h-6 flex items-center justify-center transition-colors flex-shrink-0 ml-2",
            isSelected ? "text-primary" : "text-muted-foreground hover:text-primary"
          )}
        >
          {isSelected ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Hero */}
      <div className="relative lg:hidden">
        <div className="relative h-56 sm:h-72 bg-muted">
          {sizeImageUrl ? (
            <img src={sizeImageUrl} alt={sizeName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/10">
              <span className="text-8xl">🍕</span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background via-background/80 to-transparent" />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
            <ChevronDown className="w-6 h-6 text-muted-foreground animate-bounce" />
          </div>
        </div>
      </div>

      <div className="px-4 py-4 lg:max-w-2xl lg:mx-auto lg:px-8 lg:py-8">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-foreground leading-tight">Pizza {sizeName}</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Escolha até {maxFlavors} {maxFlavors === 1 ? 'sabor' : 'sabores'}
          </p>
        </div>

        <SrPizzaButton flavors={flavors} onFlavorSelect={onSelect} />

        <div className="mt-5 space-y-4">
          {salgadasTradicionais.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-foreground mb-2">🍕 Salgadas Tradicionais</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {salgadasTradicionais.map(f => <FlavorCard key={f.id} flavor={f} />)}
              </div>
            </section>
          )}
          {salgadasEspeciais.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-foreground mb-2">⭐ Salgadas Especiais</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {salgadasEspeciais.map(f => <FlavorCard key={f.id} flavor={f} isSpecial />)}
              </div>
            </section>
          )}
          {docesTradicionais.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-foreground mb-2">🍰 Doces Tradicionais</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {docesTradicionais.map(f => <FlavorCard key={f.id} flavor={f} />)}
              </div>
            </section>
          )}
          {docesEspeciais.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-foreground mb-2">⭐ Doces Especiais</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {docesEspeciais.map(f => <FlavorCard key={f.id} flavor={f} isSpecial />)}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
});

// Edge selection step
interface EdgeStepProps {
  edges: EdgeData[];
  selectedEdge: EdgeData | null;
  onSelect: (edge: EdgeData | null) => void;
}

const EdgeStep = memo(function EdgeStep({ edges, selectedEdge, onSelect }: EdgeStepProps) {
  return (
    <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto">
      <StepHeader icon="🧀" title="Escolha a Borda" subtitle="Adicione uma borda especial" />
      <div className="space-y-2">
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "w-full flex items-center justify-between p-4 rounded-xl transition-all border",
            !selectedEdge ? "bg-primary/10 border-primary" : "bg-card border-border hover:border-muted-foreground/30"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">🚫</span>
            <span className="font-medium text-foreground">Sem Borda</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Grátis</span>
            {!selectedEdge && <Check className="w-5 h-5 text-primary" />}
          </div>
        </button>

        {edges.map(edge => (
          <button
            key={edge.id}
            onClick={() => onSelect(edge)}
            className={cn(
              "w-full flex items-center justify-between p-4 rounded-xl transition-all border",
              selectedEdge?.id === edge.id ? "bg-primary/10 border-primary" : "bg-card border-border hover:border-muted-foreground/30"
            )}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">🧀</span>
              <span className="font-medium text-foreground">{edge.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-primary">+{formatCurrency(edge.price)}</span>
              {selectedEdge?.id === edge.id && <Check className="w-5 h-5 text-primary" />}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
});

// Dough selection step
interface DoughStepProps {
  doughs: DoughData[];
  selectedDough: DoughData | null;
  onSelect: (dough: DoughData) => void;
}

const DoughStep = memo(function DoughStep({ doughs, selectedDough, onSelect }: DoughStepProps) {
  return (
    <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto">
      <StepHeader icon="🥖" title="Escolha a Massa" subtitle="Selecione o tipo de massa" />
      <div className="space-y-2">
        {doughs.map((dough, index) => {
          const isSelected = selectedDough?.id === dough.id || (!selectedDough && index === 0);
          return (
            <button
              key={dough.id}
              onClick={() => onSelect(dough)}
              className={cn(
                "w-full flex items-center justify-between p-4 rounded-xl transition-all border text-left",
                isSelected ? "bg-primary/10 border-primary" : "bg-card border-border hover:border-muted-foreground/30"
              )}
            >
              <div className="flex-1">
                <span className="font-medium text-foreground">{dough.name}</span>
                {dough.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">{dough.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 ml-3">
                {dough.price > 0 ? (
                  <span className="text-sm font-semibold text-primary">+{formatCurrency(dough.price)}</span>
                ) : (
                  <span className="text-sm text-muted-foreground">Grátis</span>
                )}
                {isSelected && <Check className="w-5 h-5 text-primary" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});

// Options step (for standard products)
interface OptionsStepProps {
  product: UnifiedFlowDrawerProps["product"];
  groups: OptionGroupData[];
  selections: FlowSelections["optionSelections"];
  onSelect: (groupId: string, item: OptionItemData, group: OptionGroupData) => void;
  onQuantityChange: (groupId: string, itemId: string, delta: number, maxSelections: number | null) => void;
}

const OptionsStep = memo(function OptionsStep({
  product,
  groups,
  selections,
  onSelect,
  onQuantityChange,
}: OptionsStepProps) {
  if (!product) return null;
  
  const basePrice = product.promotional_price ?? product.price;
  const hasPromotion = product.promotional_price !== null && product.promotional_price < product.price;

  return (
    <>
      {/* Mobile Hero */}
      <div className="relative lg:hidden">
        <div className="relative h-56 sm:h-72 bg-muted">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <span className="text-8xl">🍔</span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background via-background/80 to-transparent" />
        </div>
      </div>

      <div className="px-4 py-4 lg:max-w-2xl lg:mx-auto">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>
          {product.description && (
            <p className="text-sm text-muted-foreground mt-2">{product.description}</p>
          )}
          <div className="mt-3 flex items-center gap-2">
            <span className="text-lg font-bold text-primary">{formatCurrency(basePrice)}</span>
            {hasPromotion && (
              <span className="text-sm text-muted-foreground line-through">{formatCurrency(product.price)}</span>
            )}
          </div>
        </div>

        {groups.length > 0 ? (
          <div className="space-y-6">
            {groups.map(group => {
              const groupSelections = selections[group.id] || [];
              
              return (
                <section key={group.id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">{group.name}</h3>
                    {group.is_required && (
                      <span className="text-xs font-medium text-destructive">Obrigatório</span>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    {group.items.map(item => {
                      const selection = groupSelections.find(s => s.itemId === item.id);
                      const isSelected = !!selection;
                      const effectivePrice = item.promotional_price ?? item.price;
                      
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-xl border transition-all",
                            isSelected ? "bg-primary/5 border-primary/50" : "bg-card border-border hover:border-muted-foreground/30"
                          )}
                        >
                          <button 
                            onClick={() => onSelect(group.id, item, group)}
                            className="flex-1 text-left min-w-0"
                          >
                            <p className="font-medium text-[15px] text-foreground">{item.name}</p>
                            {item.description && (
                              <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                            )}
                            {effectivePrice > 0 && (
                              <span className="text-sm font-semibold text-primary mt-1 block">
                                +{formatCurrency(effectivePrice)}
                              </span>
                            )}
                          </button>
                          
                          {isSelected && group.selection_type === "multiple" ? (
                            <div className="flex items-center gap-2 ml-3">
                              <button
                                onClick={() => onQuantityChange(group.id, item.id, -1, group.max_selections)}
                                className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
                              >
                                <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                              </button>
                              <span className="w-5 text-center text-sm font-medium">{selection.quantity}</span>
                              <button
                                onClick={() => onQuantityChange(group.id, item.id, 1, group.max_selections)}
                                className="w-7 h-7 rounded-full bg-primary flex items-center justify-center hover:bg-primary/90"
                              >
                                <Plus className="w-3.5 h-3.5 text-primary-foreground" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => onSelect(group.id, item, group)}
                              className={cn(
                                "w-6 h-6 flex items-center justify-center transition-colors flex-shrink-0 ml-2",
                                isSelected ? "text-primary" : "text-muted-foreground hover:text-primary"
                              )}
                            >
                              {isSelected ? <Check className="w-5 h-5" /> : <Plus className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <p>Produto sem opções de personalização</p>
          </div>
        )}
      </div>
    </>
  );
});

// Upsell step
interface UpsellStepProps {
  upsell: UpsellData;
  selectedProducts: Map<string, { product: ProductData; quantity: number }>;
  onToggle: (product: ProductData) => void;
  onQuantityChange: (productId: string, delta: number) => void;
}

const UpsellStep = memo(function UpsellStep({
  upsell,
  selectedProducts,
  onToggle,
  onQuantityChange,
}: UpsellStepProps) {
  const icon = upsell.icon || "🥤";
  const cleanDescription = (upsell.description || "").replace(/<!--CONFIG:.*?-->/g, "").trim();

  return (
    <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto">
      <StepHeader icon={icon} title={upsell.title} subtitle={cleanDescription || undefined} />
      
      {upsell.products.length > 0 ? (
        <div className="space-y-2">
          {upsell.products.map(product => {
            const selected = selectedProducts.get(product.id);
            const isSelected = !!selected;
            
            return (
              <div
                key={product.id}
                className={cn(
                  "flex items-center justify-between p-3 rounded-xl border transition-all",
                  isSelected ? "bg-primary/5 border-primary/50" : "bg-card border-border hover:border-muted-foreground/30"
                )}
              >
                <button onClick={() => onToggle(product)} className="flex-1 text-left min-w-0 flex items-center gap-3">
                  {product.image_url && (
                    <img 
                      src={product.image_url} 
                      alt={product.name}
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      loading="lazy"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-[15px] text-foreground line-clamp-2">{product.name}</p>
                    <p className="text-sm font-semibold text-primary mt-0.5">
                      {formatCurrency(product.promotional_price || product.price)}
                    </p>
                  </div>
                </button>
                
                {isSelected ? (
                  <div className="flex items-center gap-2 ml-3">
                    <button
                      onClick={() => onQuantityChange(product.id, -1)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
                    >
                      <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <span className="w-5 text-center text-sm font-medium">{selected.quantity}</span>
                    <button
                      onClick={() => onQuantityChange(product.id, 1)}
                      className="w-7 h-7 rounded-full bg-primary flex items-center justify-center hover:bg-primary/90"
                    >
                      <Plus className="w-3.5 h-3.5 text-primary-foreground" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onToggle(product)}
                    className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors flex-shrink-0 ml-2"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <p>Nenhum produto disponível</p>
        </div>
      )}
    </div>
  );
});

// Additionals step (non-primary option groups for any category)
interface AdditionalsStepProps {
  groups: OptionGroupData[];
  selections: Record<string, { itemId: string; name: string; price: number; quantity: number }[]>;
  onSelect: (groupId: string, item: OptionItemData, group: OptionGroupData) => void;
  onQuantityChange: (groupId: string, itemId: string, delta: number, maxSelections: number | null) => void;
}

const AdditionalsStep = memo(function AdditionalsStep({
  groups,
  selections,
  onSelect,
  onQuantityChange,
}: AdditionalsStepProps) {
  if (groups.length === 0) {
    return (
      <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto text-center">
        <StepHeader icon="➕" title="Adicionais" subtitle="Nenhum adicional disponível" />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto">
      <StepHeader icon="➕" title="Deseja adicionar algo?" subtitle="Personalize seu pedido" />
      <div className="space-y-6">
        {groups.map(group => {
          const groupSelections = selections[group.id] || [];

          return (
            <section key={group.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">{group.name}</h3>
                {group.is_required && (
                  <span className="text-xs font-medium text-destructive">Obrigatório</span>
                )}
              </div>

              <div className="space-y-2">
                {group.items.map(item => {
                  const selection = groupSelections.find(s => s.itemId === item.id);
                  const isSelected = !!selection;
                  const effectivePrice = item.promotional_price ?? item.price;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all",
                        isSelected ? "bg-primary/5 border-primary/50" : "bg-card border-border hover:border-muted-foreground/30"
                      )}
                    >
                      <button
                        onClick={() => onSelect(group.id, item, group)}
                        className="flex-1 text-left min-w-0"
                      >
                        <p className="font-medium text-[15px] text-foreground">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                        )}
                        {effectivePrice > 0 && (
                          <span className="text-sm font-semibold text-primary mt-1 block">
                            +{formatCurrency(effectivePrice)}
                          </span>
                        )}
                      </button>

                      {isSelected && group.selection_type === "multiple" ? (
                        <div className="flex items-center gap-2 ml-3">
                          <button
                            onClick={() => onQuantityChange(group.id, item.id, -1, group.max_selections)}
                            className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
                          >
                            <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                          </button>
                          <span className="w-5 text-center text-sm font-medium">{selection.quantity}</span>
                          <button
                            onClick={() => onQuantityChange(group.id, item.id, 1, group.max_selections)}
                            className="w-7 h-7 rounded-full bg-primary flex items-center justify-center hover:bg-primary/90"
                          >
                            <Plus className="w-3.5 h-3.5 text-primary-foreground" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => onSelect(group.id, item, group)}
                          className={cn(
                            "w-6 h-6 flex items-center justify-center transition-colors flex-shrink-0 ml-2",
                            isSelected ? "text-primary" : "text-muted-foreground hover:text-primary"
                          )}
                        >
                          {isSelected ? <Check className="w-5 h-5" /> : <Plus className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
});

// Notes step
interface NotesStepProps {
  notes: string;
  onChange: (notes: string) => void;
}

const NotesStep = memo(function NotesStep({ notes, onChange }: NotesStepProps) {
  return (
    <div className="px-4 py-6 lg:max-w-2xl lg:mx-auto">
      <StepHeader icon="📝" title="Observações" subtitle="Alguma instrução especial?" />
      <Textarea
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ex: Sem cebola, bem passado, etc."
        className="w-full h-32 resize-none"
        maxLength={500}
      />
      <p className="text-xs text-muted-foreground mt-2 text-right">{notes.length}/500</p>
    </div>
  );
});

// ============ Main Component ============

function UnifiedFlowDrawer({
  open,
  onClose,
  storeId,
  categoryId,
  categoryName,
  categoryType,
  sizeId,
  sizeName,
  sizeImageUrl,
  maxFlavors = 1,
  basePrice = 0,
  product,
}: UnifiedFlowDrawerProps) {
  const { addToCart, openCartDrawer } = useCart();
  
  // Current step index
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  
  // Selection state
  const [selections, setSelections] = useState<FlowSelections>({
    flavors: [],
    edge: null,
    dough: null,
    optionSelections: {},
    additionals: [],
    upsellProducts: [],
    notes: "",
  });
  
  // Upsell product selections (separate state for current upsell step)
  const [currentUpsellSelections, setCurrentUpsellSelections] = useState<Map<string, { product: ProductData; quantity: number }>>(new Map());

  // Fetch flow configuration
  const { data: flowConfig = [] } = useQuery({
    queryKey: ["flow-config", categoryId, storeId],
    queryFn: () => fetchFlowConfigurations(categoryId, storeId),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch data based on category type
  const { data: flavors = [] } = useQuery({
    queryKey: ["flavors", categoryId, sizeId],
    queryFn: () => fetchFlavors(categoryId, sizeId!),
    enabled: open && categoryType === "pizza" && !!sizeId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: edges = [] } = useQuery({
    queryKey: ["edges", categoryId, sizeId],
    queryFn: () => fetchEdges(categoryId, sizeId!),
    enabled: open && categoryType === "pizza" && !!sizeId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: doughs = [] } = useQuery({
    queryKey: ["doughs", categoryId, sizeId],
    queryFn: () => fetchDoughs(categoryId, sizeId!),
    enabled: open && categoryType === "pizza" && !!sizeId,
    staleTime: 5 * 60 * 1000,
  });

  // Determine the item ID for per-item overrides
  // For standard: sizeId (standard_size) or product.id
  // For beverages: product could be a beverage_type
  // For pizza: sizeId (pizza_size)
  const overrideItemId = sizeId || product?.id || null;

  const { data: optionGroups = [] } = useQuery({
    queryKey: ["option-groups", categoryId, storeId, overrideItemId],
    queryFn: () => fetchOptionGroups(categoryId, storeId, overrideItemId),
    enabled: open && categoryType !== "pizza",
    staleTime: 5 * 60 * 1000,
  });

  const { data: upsells = [] } = useQuery({
    queryKey: ["category-upsells", categoryId, storeId],
    queryFn: () => fetchCategoryUpsells(categoryId, storeId),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch additionals (non-primary option groups for any category type)
  const { data: additionalGroups = [] } = useQuery({
    queryKey: ["additionals", categoryId, storeId],
    queryFn: () => fetchAdditionals(categoryId, storeId),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  // Build dynamic step list - RESPECTS flow_configurations when available
  const steps = useMemo(() => {
    const stepList: { type: string; label: string; data?: any }[] = [];

    if (flowConfig.length > 0) {
      // === USE CONFIGURED FLOW (from FlowStepsManager) ===
      for (const step of flowConfig) {
        switch (step.step_type) {
          case "flavors":
            if (categoryType === "pizza") {
              stepList.push({ type: "flavors", label: step.step_label || "Sabores" });
            }
            break;
          case "edge":
            if (edges.length > 0) {
              stepList.push({ type: "edge", label: step.step_label || "Borda" });
            }
            break;
          case "dough":
            if (doughs.length > 0) {
              stepList.push({ type: "dough", label: step.step_label || "Massa" });
            }
            break;
          case "options":
            if (optionGroups.length > 0) {
              stepList.push({ type: "options", label: step.step_label || "Personalizar" });
            }
            break;
          case "additionals":
            if (additionalGroups.length > 0) {
              stepList.push({ type: "additionals", label: step.step_label || "Adicionais" });
            }
            break;
          case "upsell":
            // Match by option_group_id (which stores the upsell modal id)
            const matchedUpsell = upsells.find(u => u.id === step.option_group_id);
            if (matchedUpsell) {
              stepList.push({ type: "upsell", label: step.step_label || matchedUpsell.title, data: matchedUpsell });
            }
            break;
          case "notes":
            stepList.push({ type: "notes", label: step.step_label || "Observações" });
            break;
        }
      }

      // Ensure notes exist (even if not in config)
      if (!stepList.some(s => s.type === "notes")) {
        stepList.push({ type: "notes", label: "Observações" });
      }

      // Add any upsells not in config (newly created)
      const configuredUpsellIds = new Set(
        flowConfig.filter(s => s.step_type === "upsell").map(s => s.option_group_id)
      );
      upsells.forEach(upsell => {
        if (!configuredUpsellIds.has(upsell.id) && !stepList.some(s => s.type === "upsell" && s.data?.id === upsell.id)) {
          // Insert before notes
          const notesIdx = stepList.findIndex(s => s.type === "notes");
          stepList.splice(notesIdx >= 0 ? notesIdx : stepList.length, 0, {
            type: "upsell", label: upsell.title, data: upsell,
          });
        }
      });
    } else {
      // === FALLBACK: auto-detect steps (no flow_configurations saved) ===
      if (categoryType === "pizza") {
        stepList.push({ type: "flavors", label: "Sabores" });
        if (edges.length > 0) stepList.push({ type: "edge", label: "Borda" });
        if (doughs.length > 0) stepList.push({ type: "dough", label: "Massa" });
      } else {
        if (optionGroups.length > 0) stepList.push({ type: "options", label: "Personalizar" });
      }

      // Additionals for all categories
      if (additionalGroups.length > 0) {
        stepList.push({ type: "additionals", label: "Adicionais" });
      }

      // Upsells
      upsells.forEach(upsell => {
        stepList.push({ type: "upsell", label: upsell.title, data: upsell });
      });

      stepList.push({ type: "notes", label: "Observações" });
    }

    return stepList;
  }, [categoryType, flowConfig, edges, doughs, optionGroups, additionalGroups, upsells]);

  const currentStep = steps[currentStepIndex];
  const isLastStep = currentStepIndex === steps.length - 1;
  const totalSteps = steps.length;

  // Calculate total price
  const totalPrice = useMemo(() => {
    let total = basePrice;
    
    // Pizza: use highest flavor price + surcharges
    if (categoryType === "pizza" && selections.flavors.length > 0) {
      const maxFlavorPrice = Math.max(...selections.flavors.map(f => f.price));
      total = maxFlavorPrice;
      selections.flavors.forEach(f => { total += f.surcharge; });
    }
    
    // Standard: use product price
    if (categoryType === "standard" && product) {
      total = product.promotional_price ?? product.price;
    }
    
    // Add edge
    if (selections.edge) total += selections.edge.price;
    
    // Add dough
    if (selections.dough) total += selections.dough.price;
    
    // Add option selections
    Object.values(selections.optionSelections).forEach(items => {
      items.forEach(item => { total += item.price * item.quantity; });
    });
    
    // Add additionals
    selections.additionals.forEach(a => { total += a.price * a.quantity; });
    
    return total;
  }, [categoryType, basePrice, product, selections]);

  // Validate current step
  const canProceed = useMemo(() => {
    if (!currentStep) return false;
    
    switch (currentStep.type) {
      case "flavors":
        return selections.flavors.length > 0;
      case "edge":
      case "dough":
      case "notes":
      case "additionals":
        return true; // Optional steps
      case "options":
        // Check required groups
        return optionGroups.every(g => {
          if (!g.is_required) return true;
          const groupSelections = selections.optionSelections[g.id] || [];
          return groupSelections.length >= g.min_selections;
        });
      case "upsell":
        return true; // Upsells are always optional
      default:
        return true;
    }
  }, [currentStep, selections, optionGroups]);

  // Handlers
  const handleFlavorSelect = useCallback((flavor: FlavorData) => {
    setSelections(prev => {
      const existing = prev.flavors.find(f => f.id === flavor.id);
      if (existing) {
        return { ...prev, flavors: prev.flavors.filter(f => f.id !== flavor.id) };
      }
      if (prev.flavors.length >= maxFlavors) {
        toast.error(`Máximo de ${maxFlavors} sabor(es)`);
        return prev;
      }
      return {
        ...prev,
        flavors: [...prev.flavors, {
          id: flavor.id,
          name: flavor.name,
          price: flavor.price,
          surcharge: flavor.surcharge,
        }],
      };
    });
  }, [maxFlavors]);

  const handleEdgeSelect = useCallback((edge: EdgeData | null) => {
    setSelections(prev => ({ ...prev, edge }));
  }, []);

  const handleDoughSelect = useCallback((dough: DoughData) => {
    setSelections(prev => ({ ...prev, dough }));
  }, []);

  const handleOptionSelect = useCallback((groupId: string, item: OptionItemData, group: OptionGroupData) => {
    setSelections(prev => {
      const groupSelections = prev.optionSelections[groupId] || [];
      const existingIndex = groupSelections.findIndex(s => s.itemId === item.id);
      
      if (existingIndex >= 0) {
        // Deselect
        const newSelections = groupSelections.filter(s => s.itemId !== item.id);
        return {
          ...prev,
          optionSelections: { ...prev.optionSelections, [groupId]: newSelections },
        };
      }
      
      // Select
      if (group.selection_type === "single") {
        return {
          ...prev,
          optionSelections: {
            ...prev.optionSelections,
            [groupId]: [{ itemId: item.id, name: item.name, price: item.promotional_price ?? item.price, quantity: 1 }],
          },
        };
      }
      
      // Multiple selection
      if (group.max_selections && groupSelections.length >= group.max_selections) {
        toast.error(`Máximo de ${group.max_selections} opções`);
        return prev;
      }
      
      return {
        ...prev,
        optionSelections: {
          ...prev.optionSelections,
          [groupId]: [...groupSelections, { itemId: item.id, name: item.name, price: item.promotional_price ?? item.price, quantity: 1 }],
        },
      };
    });
  }, []);

  const handleOptionQuantityChange = useCallback((groupId: string, itemId: string, delta: number, maxSelections: number | null) => {
    setSelections(prev => {
      const groupSelections = prev.optionSelections[groupId] || [];
      const itemIndex = groupSelections.findIndex(s => s.itemId === itemId);
      
      if (itemIndex < 0) return prev;
      
      const newQty = groupSelections[itemIndex].quantity + delta;
      
      if (newQty <= 0) {
        // Remove
        const newSelections = groupSelections.filter(s => s.itemId !== itemId);
        return {
          ...prev,
          optionSelections: { ...prev.optionSelections, [groupId]: newSelections },
        };
      }
      
      // Check max selections
      const totalQty = groupSelections.reduce((sum, s) => sum + s.quantity, 0) + delta;
      if (maxSelections && totalQty > maxSelections) {
        toast.error(`Máximo de ${maxSelections} opções`);
        return prev;
      }
      
      const newSelections = [...groupSelections];
      newSelections[itemIndex] = { ...newSelections[itemIndex], quantity: newQty };
      
      return {
        ...prev,
        optionSelections: { ...prev.optionSelections, [groupId]: newSelections },
      };
    });
  }, []);

  const handleUpsellToggle = useCallback((product: ProductData) => {
    setCurrentUpsellSelections(prev => {
      const newMap = new Map(prev);
      if (newMap.has(product.id)) {
        newMap.delete(product.id);
      } else {
        newMap.set(product.id, { product, quantity: 1 });
      }
      return newMap;
    });
  }, []);

  const handleUpsellQuantityChange = useCallback((productId: string, delta: number) => {
    setCurrentUpsellSelections(prev => {
      const newMap = new Map(prev);
      const item = newMap.get(productId);
      if (item) {
        const newQty = item.quantity + delta;
        if (newQty <= 0) {
          newMap.delete(productId);
        } else {
          newMap.set(productId, { ...item, quantity: newQty });
        }
      }
      return newMap;
    });
  }, []);

  const handleNotesChange = useCallback((notes: string) => {
    setSelections(prev => ({ ...prev, notes }));
  }, []);

  const handleNext = useCallback(() => {
    // If on upsell step, save selections
    if (currentStep?.type === "upsell") {
      const products = Array.from(currentUpsellSelections.values()).map(({ product, quantity }) => ({
        id: product.id,
        name: product.name,
        price: product.promotional_price || product.price,
        quantity,
        category: product.category_name,
      }));
      
      if (products.length > 0) {
        setSelections(prev => ({
          ...prev,
          upsellProducts: [...prev.upsellProducts, ...products],
        }));
      }
      
      setCurrentUpsellSelections(new Map());
    }
    
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStepIndex(prev => prev + 1);
    }
  }, [currentStep, isLastStep, currentUpsellSelections]);

  const handleBack = useCallback(() => {
    if (currentStepIndex === 0) {
      onClose();
    } else {
      setCurrentStepIndex(prev => prev - 1);
      setCurrentUpsellSelections(new Map());
    }
  }, [currentStepIndex, onClose]);

  const handleComplete = useCallback(() => {
    // Build cart item
    const itemParts: string[] = [];
    
    if (categoryType === "pizza") {
      // Pizza cart item
      const flavorNames = selections.flavors.map(f => f.name).join(" / ");
      itemParts.push(`Pizza ${sizeName} - ${flavorNames}`);
      
      if (selections.edge) itemParts.push(`Borda: ${selections.edge.name}`);
      if (selections.dough) itemParts.push(`Massa: ${selections.dough.name}`);
    } else if (product) {
      // Standard cart item
      itemParts.push(product.name);
      
      Object.entries(selections.optionSelections).forEach(([groupId, items]) => {
        const group = optionGroups.find(g => g.id === groupId) || additionalGroups.find(g => g.id === groupId);
        if (group && items.length > 0) {
          const itemNames = items.map(i => i.quantity > 1 ? `${i.quantity}x ${i.name}` : i.name).join(", ");
          itemParts.push(`${group.name}: ${itemNames}`);
        }
      });
    }

    // For pizza: also include additionals from optionSelections
    if (categoryType === "pizza") {
      Object.entries(selections.optionSelections).forEach(([groupId, items]) => {
        const group = additionalGroups.find(g => g.id === groupId);
        if (group && items.length > 0) {
          const itemNames = items.map(i => i.quantity > 1 ? `${i.quantity}x ${i.name}` : i.name).join(", ");
          itemParts.push(`${group.name}: ${itemNames}`);
        }
      });
    }
    
    // Add legacy additionals (if any)
    if (selections.additionals.length > 0) {
      const additionalNames = selections.additionals.map(a => a.quantity > 1 ? `${a.quantity}x ${a.name}` : a.name).join(", ");
      itemParts.push(`Adicionais: ${additionalNames}`);
    }

    const cartItemName = itemParts[0];
    const cartItemDescription = itemParts.slice(1).join(" • ");
    const fullDescription = [cartItemDescription, selections.notes].filter(Boolean).join(" | Obs: ");
    
    // Add main item to cart
    addToCart({
      id: `${categoryType === "pizza" ? "pizza" : product?.id}-${Date.now()}`,
      product_id: product?.id || undefined,
      name: cartItemName,
      price: totalPrice,
      quantity: 1,
      category: categoryName,
      description: fullDescription || undefined,
      image_url: (categoryType === "pizza" ? sizeImageUrl : product?.image_url) || undefined,
    });
    
    // Add upsell products separately
    selections.upsellProducts.forEach(up => {
      addToCart({
        id: up.id,
        product_id: up.id,
        name: up.name,
        price: up.price,
        quantity: up.quantity,
        category: up.category,
      });
    });
    
    toast.success("Adicionado ao carrinho!");
    onClose();
    openCartDrawer();
  }, [categoryType, sizeName, product, selections, totalPrice, categoryName, optionGroups, addToCart, onClose, openCartDrawer]);

  // Reset state when drawer closes
  useEffect(() => {
    if (!open) {
      setCurrentStepIndex(0);
      setSelections({
        flavors: [],
        edge: null,
        dough: null,
        optionSelections: {},
        additionals: [],
        upsellProducts: [],
        notes: "",
      });
      setCurrentUpsellSelections(new Map());
    }
  }, [open]);

  // Render current step content
  const renderStepContent = () => {
    if (!currentStep) return null;
    
    switch (currentStep.type) {
      case "flavors":
        return (
          <FlavorStep
            flavors={flavors}
            selectedFlavors={selections.flavors}
            maxFlavors={maxFlavors}
            sizeName={sizeName || ""}
            sizeImageUrl={sizeImageUrl}
            onSelect={handleFlavorSelect}
          />
        );
      case "edge":
        return (
          <EdgeStep
            edges={edges}
            selectedEdge={selections.edge}
            onSelect={handleEdgeSelect}
          />
        );
      case "dough":
        return (
          <DoughStep
            doughs={doughs}
            selectedDough={selections.dough}
            onSelect={handleDoughSelect}
          />
        );
      case "options":
        return (
          <OptionsStep
            product={product}
            groups={optionGroups}
            selections={selections.optionSelections}
            onSelect={handleOptionSelect}
            onQuantityChange={handleOptionQuantityChange}
          />
        );
      case "upsell":
        return (
          <UpsellStep
            upsell={currentStep.data}
            selectedProducts={currentUpsellSelections}
            onToggle={handleUpsellToggle}
            onQuantityChange={handleUpsellQuantityChange}
          />
        );
      case "additionals":
        return (
          <AdditionalsStep
            groups={additionalGroups}
            selections={selections.optionSelections}
            onSelect={handleOptionSelect}
            onQuantityChange={handleOptionQuantityChange}
          />
        );
      case "notes":
        return (
          <NotesStep
            notes={selections.notes}
            onChange={handleNotesChange}
          />
        );
      default:
        return null;
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />
      
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-muted shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/95 backdrop-blur-sm sticky top-0 z-10">
          <button
            onClick={handleBack}
            className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex-1 text-center">
            <p className="text-sm font-medium text-foreground">{currentStep?.label}</p>
            <p className="text-xs text-muted-foreground">
              Passo {currentStepIndex + 1} de {totalSteps}
            </p>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 -mr-2 rounded-full hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {renderStepContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-border bg-muted/95 backdrop-blur-sm safe-area-pb">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-lg font-bold text-primary">{formatCurrency(totalPrice)}</span>
          </div>
          
          <Button
            onClick={handleNext}
            disabled={!canProceed}
            className="w-full h-12 text-base font-semibold"
          >
            {isLastStep ? (
              <>Adicionar ao Carrinho • {formatCurrency(totalPrice)}</>
            ) : (
              <>Continuar <ChevronRight className="w-5 h-5 ml-1" /></>
            )}
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default memo(UnifiedFlowDrawer);
