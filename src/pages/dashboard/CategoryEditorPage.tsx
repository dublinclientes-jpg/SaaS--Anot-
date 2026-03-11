// Category Editor Page - PIZZA ONLY - Compact Layout with Flow Sync
// Non-pizza types are handled by UnifiedCategoryPage → StandardCategoryEditor
import { useState, useEffect, KeyboardEvent, forwardRef } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";
import { Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CompactPizzaSizeItem, PizzaSize } from "@/components/admin/CompactPizzaSizeItem";
import { CompactPizzaOptionItem, PizzaOption, OptionPrice } from "@/components/admin/CompactPizzaOptionItem";
import { syncCategoryUpsellModals } from "@/shared/lib/upsellSync";
import FlowStepsManager from "@/components/admin/FlowStepsManager";


const PIZZA_STEPS = [
  { id: 1, label: "Categoria" },
  { id: 2, label: "Tamanhos" },
  { id: 3, label: "Bordas" },
  { id: 4, label: "Massas" },
  { id: 5, label: "Adicionais" },
];

const DAYS = [
  { key: 'sunday', label: 'Domingo', short: 'D' },
  { key: 'monday', label: 'Segunda', short: 'S' },
  { key: 'tuesday', label: 'Terça', short: 'T' },
  { key: 'wednesday', label: 'Quarta', short: 'Q' },
  { key: 'thursday', label: 'Quinta', short: 'Q' },
  { key: 'friday', label: 'Sexta', short: 'S' },
  { key: 'saturday', label: 'Sábado', short: 'S' },
];

interface ScheduleItem {
  days: string[];
  startTime: string;
  endTime: string;
}

const CategoryEditorPage = forwardRef<HTMLDivElement>(function CategoryEditorPage(_props, ref) {
  const navigate = useNavigate();
  const { profile: authProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const modelParam = searchParams.get('model'); // From CategoryModelSelector
  const templateParam = searchParams.get('template'); // Template for standard categories
  const stepParam = searchParams.get('step');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!!searchParams.get('edit'));
  const [storeId, setStoreId] = useState<string | null>(null);
  
  // REDIRECT: If accessed directly without valid pizza params, go back
  useEffect(() => {
    if (!editId && !modelParam) {
      navigate('/dashboard/products', { replace: true });
    }
  }, [editId, modelParam, navigate]);
  
  // Form state
  // All sections shown at once (no step navigation)
  const [name, setName] = useState("");
  const [isPromotion, setIsPromotion] = useState(false);
  const [promotionMessage, setPromotionMessage] = useState("");
  const [availability, setAvailability] = useState<"always" | "paused" | "scheduled">("always");
  const [schedules, setSchedules] = useState<ScheduleItem[]>([
    { days: [], startTime: "00:00", endTime: "23:59" }
  ]);
  const [channels, setChannels] = useState({
    all: true,
    appGarcom: true,
    pdv: true,
    cardapioDigital: true,
    cardapioQRCode: true,
  });
  
   
  
  // Pizza sizes state
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([
    { id: crypto.randomUUID(), image: null, name: "", description: "", slices: 4, flavors: 1, priceModel: "highest", isOut: false, basePrice: 0, isFeatured: false, featuredLabel: "Destaque" }
  ]);

  // Pizza options (edges, doughs, extras) - unified structure
  const [hasEdges, setHasEdges] = useState<"yes" | "no">("no");
  const [edgesRequired, setEdgesRequired] = useState<"optional" | "required">("optional");
  const [pizzaEdges, setPizzaEdges] = useState<PizzaOption[]>([]);

  const [hasDoughs, setHasDoughs] = useState<"yes" | "no">("no");
  const [doughsRequired, setDoughsRequired] = useState<"optional" | "required">("optional");
  const [pizzaDoughs, setPizzaDoughs] = useState<PizzaOption[]>([]);

  const [hasExtras, setHasExtras] = useState<"yes" | "no">("no");
  const [extrasRequired, setExtrasRequired] = useState<"optional" | "required">("optional");
  const [extrasMin, setExtrasMin] = useState(0);
  const [extrasMax, setExtrasMax] = useState(10);
  const [pizzaExtras, setPizzaExtras] = useState<PizzaOption[]>([]);

  // Promotion modal state
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionPercent, setPromotionPercent] = useState("");

  // Helper function to create prices based on pizza sizes
  const createOptionPrices = (): OptionPrice[] => {
    return pizzaSizes.map(size => ({
      sizeId: size.id,
      sizeName: size.name || "Tamanho",
      enabled: false,
      price: "0"
    }));
  };

  // ===== EDGES =====
  const addPizzaEdge = () => {
    setPizzaEdges(prev => [...prev, {
      id: crypto.randomUUID(),
      title: "",
      isOut: false,
      prices: createOptionPrices()
    }]);
  };

  const removePizzaEdge = (id: string) => {
    if (pizzaEdges.length > 1) {
      setPizzaEdges(prev => prev.filter(e => e.id !== id));
    }
  };

  const updatePizzaEdge = (id: string, field: keyof PizzaOption, value: any) => {
    setPizzaEdges(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const updateEdgePrice = (edgeId: string, sizeId: string, field: "enabled" | "price", value: any) => {
    setPizzaEdges(prev => prev.map(edge => {
      if (edge.id !== edgeId) return edge;
      return {
        ...edge,
        prices: edge.prices.map(p => p.sizeId === sizeId ? { ...p, [field]: value } : p)
      };
    }));
  };

  useEffect(() => {
    if (hasEdges === "yes" && pizzaEdges.length === 0) {
      addPizzaEdge();
    }
  }, [hasEdges]);

  useEffect(() => {
    if (pizzaEdges.length > 0) {
      setPizzaEdges(prev => prev.map(edge => ({
        ...edge,
        prices: pizzaSizes.map(size => {
          const existingPrice = edge.prices.find(p => p.sizeId === size.id);
          return existingPrice 
            ? { ...existingPrice, sizeName: size.name || "Tamanho" }
            : { sizeId: size.id, sizeName: size.name || "Tamanho", enabled: false, price: "0" };
        })
      })));
    }
  }, [pizzaSizes]);

  // ===== DOUGHS =====
  const addPizzaDough = () => {
    setPizzaDoughs(prev => [...prev, {
      id: crypto.randomUUID(),
      title: "",
      isOut: false,
      prices: createOptionPrices()
    }]);
  };

  const removePizzaDough = (id: string) => {
    if (pizzaDoughs.length > 1) {
      setPizzaDoughs(prev => prev.filter(e => e.id !== id));
    }
  };

  const updatePizzaDough = (id: string, field: keyof PizzaOption, value: any) => {
    setPizzaDoughs(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const updateDoughPrice = (doughId: string, sizeId: string, field: "enabled" | "price", value: any) => {
    setPizzaDoughs(prev => prev.map(dough => {
      if (dough.id !== doughId) return dough;
      return {
        ...dough,
        prices: dough.prices.map(p => p.sizeId === sizeId ? { ...p, [field]: value } : p)
      };
    }));
  };

  useEffect(() => {
    if (hasDoughs === "yes" && pizzaDoughs.length === 0) {
      addPizzaDough();
    }
  }, [hasDoughs]);

  useEffect(() => {
    if (pizzaDoughs.length > 0) {
      setPizzaDoughs(prev => prev.map(dough => ({
        ...dough,
        prices: pizzaSizes.map(size => {
          const existingPrice = dough.prices.find(p => p.sizeId === size.id);
          return existingPrice 
            ? { ...existingPrice, sizeName: size.name || "Tamanho" }
            : { sizeId: size.id, sizeName: size.name || "Tamanho", enabled: false, price: "0" };
        })
      })));
    }
  }, [pizzaSizes]);

  // ===== EXTRAS =====
  const addPizzaExtra = () => {
    setPizzaExtras(prev => [...prev, {
      id: crypto.randomUUID(),
      title: "",
      isOut: false,
      prices: createOptionPrices()
    }]);
  };

  const removePizzaExtra = (id: string) => {
    if (pizzaExtras.length > 1) {
      setPizzaExtras(prev => prev.filter(e => e.id !== id));
    }
  };

  const updatePizzaExtra = (id: string, field: keyof PizzaOption, value: any) => {
    setPizzaExtras(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const updateExtraPrice = (extraId: string, sizeId: string, field: "enabled" | "price", value: any) => {
    setPizzaExtras(prev => prev.map(extra => {
      if (extra.id !== extraId) return extra;
      return {
        ...extra,
        prices: extra.prices.map(p => p.sizeId === sizeId ? { ...p, [field]: value } : p)
      };
    }));
  };

  useEffect(() => {
    if (hasExtras === "yes" && pizzaExtras.length === 0) {
      addPizzaExtra();
    }
  }, [hasExtras]);

  useEffect(() => {
    if (pizzaExtras.length > 0) {
      setPizzaExtras(prev => prev.map(extra => ({
        ...extra,
        prices: pizzaSizes.map(size => {
          const existingPrice = extra.prices.find(p => p.sizeId === size.id);
          return existingPrice 
            ? { ...existingPrice, sizeName: size.name || "Tamanho" }
            : { sizeId: size.id, sizeName: size.name || "Tamanho", enabled: false, price: "0" };
        })
      })));
    }
  }, [pizzaSizes]);

  useEffect(() => {
    loadStoreId();
    if (editId) {
      loadCategory(editId);
    }
  }, [editId]);


  const loadStoreId = async () => {
    if (authProfile?.store_id) {
      setStoreId(authProfile.store_id);
    }
  };

  const loadCategory = async (id: string) => {
    setInitialLoading(true);
    try {
      const { data: categoryData } = await supabase
        .from("categories")
        .select("*")
        .eq("id", id)
        .single();

      if (!categoryData) return;

      setName(categoryData.name);
      setIsPromotion(!!categoryData.description);
      setPromotionMessage(categoryData.description || "");
      setAvailability(categoryData.is_active ? "always" : "paused");
      

      const categoryType = categoryData.category_type ?? "pizza";
      
      // Non-pizza categories - redirect to unified page (which handles standard/beverages)
      if (categoryType === "standard" || categoryType === "beverages" || categoryType === "padrao") {
        navigate(`/dashboard/category/edit?edit=${id}`, { replace: true });
        return;
      }
      
      // Continue loading pizza category data

      if (categoryType === "pizza") {
        const { data: sizesData } = await supabase
          .from("pizza_sizes")
          .select("*")
          .eq("category_id", id)
          .order("display_order");

        if (sizesData && sizesData.length > 0) {
          const loadedSizes: PizzaSize[] = sizesData.map(size => ({
            id: size.id,
            image: size.image_url,
            name: size.name,
            description: size.description || "",
            slices: size.slices,
            flavors: size.max_flavors,
            priceModel: size.price_model as "sum" | "average" | "highest",
            isOut: !size.is_active,
            basePrice: size.base_price || 0,
            isFeatured: !!(size as any).is_featured,
            featuredLabel: (size as any).featured_label || "Destaque",
          }));
          setPizzaSizes(loadedSizes);
        }

        // Load edges
        const { data: edgesData } = await supabase
          .from("pizza_edges")
          .select("*")
          .eq("category_id", id)
          .order("display_order");

        if (edgesData && edgesData.length > 0) {
          // Fetch edge prices from item_prices
          const edgeIds = edgesData.map(e => e.id);
          const { data: edgePrices } = await supabase
            .from("item_prices")
            .select("item_id, size_id, price, is_available")
            .in("item_id", edgeIds)
            .eq("item_type", "edge");

          setHasEdges("yes");
          const loadedEdges: PizzaOption[] = edgesData.map(edge => ({
            id: edge.id,
            title: edge.name,
            isOut: !edge.is_active,
            prices: sizesData?.map(size => {
              const priceData = (edgePrices || []).find((p: any) => p.item_id === edge.id && p.size_id === size.id);
              return {
                sizeId: size.id,
                sizeName: size.name,
                enabled: priceData?.is_available ?? false,
                price: priceData?.price?.toString() ?? "0",
              };
            }) || [],
          }));
          setPizzaEdges(loadedEdges);
        }

        // Load doughs
        const { data: doughsData } = await supabase
          .from("pizza_doughs")
          .select("*")
          .eq("category_id", id)
          .order("display_order");

        if (doughsData && doughsData.length > 0) {
          const doughIds = doughsData.map(d => d.id);
          const { data: doughPrices } = await supabase
            .from("item_prices")
            .select("item_id, size_id, price, is_available")
            .in("item_id", doughIds)
            .eq("item_type", "dough");

          setHasDoughs("yes");
          const loadedDoughs: PizzaOption[] = doughsData.map(dough => ({
            id: dough.id,
            title: dough.name,
            isOut: !dough.is_active,
            prices: sizesData?.map(size => {
              const priceData = (doughPrices || []).find((p: any) => p.item_id === dough.id && p.size_id === size.id);
              return {
                sizeId: size.id,
                sizeName: size.name,
                enabled: priceData?.is_available ?? false,
                price: priceData?.price?.toString() ?? "0",
              };
            }) || [],
          }));
          setPizzaDoughs(loadedDoughs);
        }

        // Load extras (additionals) from category_option_groups
        const { data: extrasGroupData } = await supabase
          .from("category_option_groups")
          .select("*, category_option_items(*)")
          .eq("category_id", id)
          .eq("name", "Adicionais")
          .maybeSingle();

        if (extrasGroupData) {
          setHasExtras("yes");
          setExtrasRequired(extrasGroupData.is_required ? "required" : "optional");
          setExtrasMin(extrasGroupData.min_selections ?? 0);
          setExtrasMax(extrasGroupData.max_selections ?? 10);
          
          const items = extrasGroupData.category_option_items || [];
          if (items.length > 0) {
            const loadedExtras: PizzaOption[] = items
              .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
              .map((item: any) => ({
                id: item.id,
                title: item.name,
                isOut: !item.is_active,
                prices: sizesData?.map(size => ({
                  sizeId: size.id,
                  sizeName: size.name,
                  enabled: true,
                  price: (item.additional_price ?? 0).toString(),
                })) || [],
              }));
            setPizzaExtras(loadedExtras);
          }
        }
      }
    } catch (error) {
      console.error("Error loading category:", error);
      toast.error("Erro ao carregar categoria");
    } finally {
      setInitialLoading(false);
    }
  };

  const handleChannelChange = (channel: keyof typeof channels, checked: boolean) => {
    if (channel === "all") {
      setChannels({
        all: checked,
        appGarcom: checked,
        pdv: checked,
        cardapioDigital: checked,
        cardapioQRCode: checked,
      });
    } else {
      const newChannels = { ...channels, [channel]: checked };
      const allChecked = newChannels.appGarcom && newChannels.pdv && newChannels.cardapioDigital && newChannels.cardapioQRCode;
      setChannels({ ...newChannels, all: allChecked });
    }
  };

  const toggleDay = (scheduleIndex: number, dayKey: string) => {
    setSchedules(prev => {
      const newSchedules = [...prev];
      const days = newSchedules[scheduleIndex].days;
      if (days.includes(dayKey)) {
        newSchedules[scheduleIndex].days = days.filter(d => d !== dayKey);
      } else {
        newSchedules[scheduleIndex].days = [...days, dayKey];
      }
      return newSchedules;
    });
  };

  const addSchedule = () => {
    setSchedules(prev => [...prev, { days: [], startTime: "00:00", endTime: "23:59" }]);
  };

  const removeSchedule = (index: number) => {
    if (schedules.length > 1) {
      setSchedules(prev => prev.filter((_, i) => i !== index));
    }
  };

  // Pizza sizes functions
  const addPizzaSize = () => {
    setPizzaSizes(prev => [...prev, { 
      id: crypto.randomUUID(), 
      image: null, 
      name: "", 
      description: "",
      slices: 4, 
      flavors: 1, 
      priceModel: "highest", 
      isOut: false,
      basePrice: 0,
      isFeatured: false,
      featuredLabel: "Destaque",
    }]);
  };

  const removePizzaSize = (id: string) => {
    if (pizzaSizes.length > 1) {
      setPizzaSizes(prev => prev.filter(s => s.id !== id));
    }
  };

  const updatePizzaSize = (id: string, field: keyof PizzaSize, value: any) => {
    setPizzaSizes(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const incrementValue = (id: string, field: "slices" | "flavors") => {
    setPizzaSizes(prev => prev.map(s => s.id === id ? { ...s, [field]: s[field] + 1 } : s));
  };

  const decrementValue = (id: string, field: "slices" | "flavors") => {
    setPizzaSizes(prev => prev.map(s => s.id === id && s[field] > 1 ? { ...s, [field]: s[field] - 1 } : s));
  };

  // Handle Enter key to add new size
  const handleSizeKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // If it's the last size, add a new one
      if (index === pizzaSizes.length - 1) {
        addPizzaSize();
        // Focus the new input after render
        setTimeout(() => {
          const inputs = document.querySelectorAll('[data-size-input]');
          const lastInput = inputs[inputs.length - 1] as HTMLInputElement;
          lastInput?.focus();
        }, 50);
      }
    }
  };

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPizzaSizes((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };


  const handleEdgeDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPizzaEdges((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleDoughDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPizzaDoughs((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleExtrasDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPizzaExtras((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSave = async (createItems?: boolean) => {
    if (!storeId || !name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    if (pizzaSizes.filter(s => s.name.trim()).length === 0) {
      toast.error("Adicione pelo menos um tamanho de pizza");
      return;
    }

    setLoading(true);
    try {
      const slug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      const data = {
        store_id: storeId,
        name: name.trim(),
        slug,
        description: isPromotion ? promotionMessage : null,
        is_active: availability !== "paused",
        category_type: "pizza",
        use_sequential_flow: true,
        display_mode: "list",
        image_url: null,
      };

      let categoryId: string;

      if (editId) {
        const { error } = await supabase
          .from("categories")
          .update(data)
          .eq("id", editId);

        if (error) throw error;
        categoryId = editId;
        
        // Always clean up option groups before saving (pizza mode only now)
        await supabase
          .from("category_option_groups")
          .delete()
          .eq("category_id", categoryId);
      } else {
        const { data: result, error } = await supabase
          .from("categories")
          .insert(data)
          .select("id")
          .single();

        if (error) throw error;
        categoryId = result.id;
      }

      // Save pizza options
      await savePizzaOptionGroups(categoryId);
      // Auto-sync flow_configurations based on options
      await syncFlowConfigurations(categoryId);
      
      // Auto-create upsell modals for edges/doughs/extras
      await syncCategoryUpsellModals({
        storeId,
        categoryId,
        categoryName: name.trim(),
        categoryType: "pizza",
        hasEdges: hasEdges === "yes" && pizzaEdges.filter(e => e.title.trim()).length > 0,
        hasDoughs: hasDoughs === "yes" && pizzaDoughs.filter(d => d.title.trim()).length > 0,
        hasAdditionals: hasExtras === "yes" && pizzaExtras.filter(e => e.title.trim()).length > 0,
      });

      toast.success(editId ? "Categoria atualizada!" : "Categoria criada!");

      if (createItems) {
        navigate(`/dashboard/pizza-flavors?categoryId=${categoryId}`);
      } else {
        navigate("/dashboard/products");
      }
    } catch (error: any) {
      console.error("Error saving category:", error);
      toast.error(error.message || "Erro ao salvar categoria");
    } finally {
      setLoading(false);
    }
  };


  // Auto-sync flow_configurations based on category options
  const syncFlowConfigurations = async (categoryId: string) => {
    if (!storeId) return;

    // Check if flow configurations already exist
    const { data: existingConfig } = await supabase
      .from("flow_configurations")
      .select("id")
      .eq("category_id", categoryId)
      .eq("store_id", storeId);

    if (existingConfig && existingConfig.length > 0) {
      // Update existing: sync edge/dough enabled state
      if (hasEdges === "no") {
        await supabase
          .from("flow_configurations")
          .update({ is_enabled: false })
          .eq("category_id", categoryId)
          .eq("store_id", storeId)
          .eq("step_type", "edge");
      }
      if (hasDoughs === "no") {
        await supabase
          .from("flow_configurations")
          .update({ is_enabled: false })
          .eq("category_id", categoryId)
          .eq("store_id", storeId)
          .eq("step_type", "dough");
      }
    } else {
      // Create default flow configurations for new pizza category
      const steps = [
        { step_type: "flavors", step_label: "Sabores", step_order: 1, is_enabled: true, is_required: true, skip_if_single: false },
        { step_type: "edge", step_label: "Borda", step_order: 2, is_enabled: hasEdges === "yes", is_required: false, skip_if_single: true },
        { step_type: "dough", step_label: "Massa", step_order: 3, is_enabled: hasDoughs === "yes", is_required: false, skip_if_single: true },
        { step_type: "notes", step_label: "Observações", step_order: 4, is_enabled: true, is_required: false, skip_if_single: false },
      ];

      await supabase
        .from("flow_configurations")
        .insert(steps.map(step => ({
          store_id: storeId,
          category_id: categoryId,
          ...step,
        })));
    }
  };

  const savePizzaOptionGroups = async (categoryId: string) => {
    if (!storeId) return;

    const validSizes = pizzaSizes.filter(s => s.name.trim());
    
    if (editId) {
      const { data: existingEdges } = await supabase
        .from("pizza_edges")
        .select("id")
        .eq("category_id", categoryId);
      
      if (existingEdges && existingEdges.length > 0) {
        const edgeIds = existingEdges.map(e => e.id);
        await supabase.from("item_prices").delete().in("item_id", edgeIds).eq("item_type", "edge");
      }
      
      const { data: existingDoughs } = await supabase
        .from("pizza_doughs")
        .select("id")
        .eq("category_id", categoryId);
      
      if (existingDoughs && existingDoughs.length > 0) {
        const doughIds = existingDoughs.map(d => d.id);
        await supabase.from("item_prices").delete().in("item_id", doughIds).eq("item_type", "dough");
      }
      
      // Delete existing option groups and items (for edges, doughs, extras, etc.)
      const { data: existingGroups } = await supabase
        .from("category_option_groups")
        .select("id")
        .eq("category_id", categoryId);
      
      if (existingGroups && existingGroups.length > 0) {
        const groupIds = existingGroups.map(g => g.id);
        await supabase.from("category_option_items").delete().in("group_id", groupIds);
        await supabase.from("category_option_groups").delete().eq("category_id", categoryId);
      }
      
      await supabase.from("pizza_edges").delete().eq("category_id", categoryId);
      await supabase.from("pizza_doughs").delete().eq("category_id", categoryId);
      await supabase.from("pizza_sizes").delete().eq("category_id", categoryId);
    }
    
    const sizeIdMap: Record<string, string> = {};
    
    if (validSizes.length > 0) {
      const sizesToInsert = validSizes.map((size, index) => {
        const newId = crypto.randomUUID();
        sizeIdMap[size.id] = newId;
        return {
          id: newId,
          store_id: storeId,
          category_id: categoryId,
          name: size.name,
          description: size.description || null,
          slices: size.slices,
          max_flavors: size.flavors,
          min_flavors: 1,
          base_price: size.basePrice || 0,
          price_model: size.priceModel,
          image_url: size.image,
          is_active: !size.isOut,
          is_featured: size.isFeatured || false,
          featured_label: size.featuredLabel || "Destaque",
          display_order: index,
        };
      });

      const { error: sizesError } = await supabase
        .from("pizza_sizes")
        .insert(sizesToInsert);

      if (sizesError) throw sizesError;
    }
    
    if (validSizes.length > 0) {
      const { data: sizesGroup, error: sizesGroupError } = await supabase
        .from("category_option_groups")
        .insert({
          store_id: storeId,
          category_id: categoryId,
          name: "Tamanho",
          selection_type: "single",
          is_required: true,
          is_primary: true,
          min_selections: 1,
          max_selections: 1,
          display_order: 0,
          display_mode: "modal",
          item_layout: "grid-2",
          show_item_images: true,
        })
        .select("id")
        .single();

      if (sizesGroupError) throw sizesGroupError;

      const sizeItems = validSizes.map((size, index) => ({
        store_id: storeId,
        group_id: sizesGroup.id,
        name: size.name,
        additional_price: size.basePrice || 0,
        display_order: index,
        is_active: !size.isOut,
      }));

      const { error: sizeItemsError } = await supabase
        .from("category_option_items")
        .insert(sizeItems);

      if (sizeItemsError) throw sizeItemsError;
    }

    const { error: saboresGroupError } = await supabase
      .from("category_option_groups")
      .insert({
        store_id: storeId,
        category_id: categoryId,
        name: "Sabor",
        selection_type: "single",
        is_required: true,
        is_primary: false,
        min_selections: 1,
        max_selections: 1,
        display_order: 1,
        display_mode: "modal",
        item_layout: "grid-2",
        show_item_images: true,
      });

    if (saboresGroupError) throw saboresGroupError;

    // Save Edges
    if (hasEdges === "yes" && pizzaEdges.length > 0) {
      const validEdges = pizzaEdges.filter(e => e.title.trim());
      if (validEdges.length > 0) {
        const edgesToInsert = validEdges.map((edge, index) => ({
          id: crypto.randomUUID(),
          store_id: storeId,
          category_id: categoryId,
          name: edge.title,
          description: edge.description || null,
          is_active: !edge.isOut,
          is_featured: edge.isFeatured || false,
          featured_label: edge.featuredLabel || "Destaque",
          display_order: index,
        }));

        const { data: insertedEdges, error: edgesError } = await supabase
          .from("pizza_edges")
          .insert(edgesToInsert)
          .select("id");

        if (edgesError) throw edgesError;

        const edgePricesToInsert: any[] = [];
        validEdges.forEach((edge, edgeIndex) => {
          const insertedEdgeId = insertedEdges?.[edgeIndex]?.id;
          if (!insertedEdgeId) return;

          edge.prices.forEach((price) => {
            const newSizeId = sizeIdMap[price.sizeId];
            if (newSizeId) {
              edgePricesToInsert.push({
                item_id: insertedEdgeId,
                item_type: "edge",
                size_id: newSizeId,
                price: parseFloat(price.price) || 0,
                is_available: price.enabled,
                store_id: storeId,
              });
            }
          });
        });

        if (edgePricesToInsert.length > 0) {
          const { error: edgePricesError } = await supabase
            .from("item_prices")
            .insert(edgePricesToInsert);

          if (edgePricesError) throw edgePricesError;
        }

        const { data: edgesGroup, error: edgesGroupError } = await supabase
          .from("category_option_groups")
          .insert({
            store_id: storeId,
            category_id: categoryId,
            name: "Borda",
            selection_type: "single",
            is_required: edgesRequired === "required",
            is_primary: false,
            min_selections: edgesRequired === "required" ? 1 : 0,
            max_selections: 1,
            display_order: 3,
            display_mode: "modal",
            item_layout: "list",
            show_item_images: false,
          })
          .select("id")
          .single();

        if (edgesGroupError) throw edgesGroupError;

        const edgeItems = validEdges.map((edge, index) => {
          const enabledPrice = edge.prices.find(p => p.enabled);
          return {
            store_id: storeId,
            group_id: edgesGroup.id,
            name: edge.title,
            additional_price: enabledPrice ? parseFloat(enabledPrice.price) || 0 : 0,
            display_order: index,
            is_active: !edge.isOut,
          };
        });

        const { error: edgeItemsError } = await supabase
          .from("category_option_items")
          .insert(edgeItems);

        if (edgeItemsError) throw edgeItemsError;
      }
    }

    // Save Doughs
    if (hasDoughs === "yes" && pizzaDoughs.length > 0) {
      const validDoughs = pizzaDoughs.filter(d => d.title.trim());
      if (validDoughs.length > 0) {
        const doughsToInsert = validDoughs.map((dough, index) => ({
          id: crypto.randomUUID(),
          store_id: storeId,
          category_id: categoryId,
          name: dough.title,
          description: dough.description || null,
          is_active: !dough.isOut,
          is_featured: dough.isFeatured || false,
          featured_label: dough.featuredLabel || "Destaque",
          display_order: index,
        }));

        const { data: insertedDoughs, error: doughsError } = await supabase
          .from("pizza_doughs")
          .insert(doughsToInsert)
          .select("id");

        if (doughsError) throw doughsError;

        const doughPricesToInsert: any[] = [];
        validDoughs.forEach((dough, doughIndex) => {
          const insertedDoughId = insertedDoughs?.[doughIndex]?.id;
          if (!insertedDoughId) return;

          dough.prices.forEach((price) => {
            const newSizeId = sizeIdMap[price.sizeId];
            if (newSizeId) {
              doughPricesToInsert.push({
                item_id: insertedDoughId,
                item_type: "dough",
                size_id: newSizeId,
                price: parseFloat(price.price) || 0,
                is_available: price.enabled,
                store_id: storeId,
              });
            }
          });
        });

        if (doughPricesToInsert.length > 0) {
          const { error: doughPricesError } = await supabase
            .from("item_prices")
            .insert(doughPricesToInsert);

          if (doughPricesError) throw doughPricesError;
        }

        const { data: doughsGroup, error: doughsGroupError } = await supabase
          .from("category_option_groups")
          .insert({
            store_id: storeId,
            category_id: categoryId,
            name: "Massa",
            selection_type: "single",
            is_required: doughsRequired === "required",
            is_primary: false,
            min_selections: doughsRequired === "required" ? 1 : 0,
            max_selections: 1,
            display_order: 4,
            display_mode: "modal",
            item_layout: "list",
            show_item_images: false,
          })
          .select("id")
          .single();

        if (doughsGroupError) throw doughsGroupError;

        const doughItems = validDoughs.map((dough, index) => {
          const enabledPrice = dough.prices.find(p => p.enabled);
          return {
            store_id: storeId,
            group_id: doughsGroup.id,
            name: dough.title,
            additional_price: enabledPrice ? parseFloat(enabledPrice.price) || 0 : 0,
            display_order: index,
            is_active: !dough.isOut,
          };
        });

        const { error: doughItemsError } = await supabase
          .from("category_option_items")
          .insert(doughItems);

        if (doughItemsError) throw doughItemsError;
      }
    }

    // Save Extras
    if (hasExtras === "yes" && pizzaExtras.length > 0) {
      const validExtras = pizzaExtras.filter(e => e.title.trim());
      if (validExtras.length > 0) {
        const { data: extrasGroup, error: extrasGroupError } = await supabase
          .from("category_option_groups")
          .insert({
            store_id: storeId,
            category_id: categoryId,
            name: "Adicionais",
            selection_type: "multiple",
            is_required: extrasRequired === "required",
            is_primary: false,
            min_selections: extrasRequired === "required" ? extrasMin : 0,
            max_selections: extrasMax,
            display_order: 5,
            display_mode: "modal",
            item_layout: "list",
            show_item_images: false,
          })
          .select("id")
          .single();

        if (extrasGroupError) throw extrasGroupError;

        const extraItems = validExtras.map((extra, index) => {
          const enabledPrice = extra.prices.find(p => p.enabled);
          return {
            store_id: storeId,
            group_id: extrasGroup.id,
            name: extra.title,
            additional_price: enabledPrice ? parseFloat(enabledPrice.price) || 0 : 0,
            display_order: index,
            is_active: !extra.isOut,
          };
        });

        const { error: extraItemsError } = await supabase
          .from("category_option_items")
          .insert(extraItems);

        if (extraItemsError) throw extraItemsError;
      }
    }
  };

  const handleClose = () => navigate("/dashboard/products");

  // Category Form Content (Pizza only)
  const CategoryFormContent = (
    <div className="space-y-4">
      {/* Row 1: Nome + Promoção */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr,auto] gap-4 items-end">
        <div className="space-y-1">
          <Label className="text-xs font-medium text-foreground">Nome da categoria *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Pizzas Salgadas"
            className="h-9 text-sm border-border bg-background"
          />
        </div>
        <div className="flex items-center gap-3 pb-0.5">
          <Switch
            checked={isPromotion}
            onCheckedChange={(checked) => {
              if (checked) {
                setShowPromotionModal(true);
              } else {
                setIsPromotion(false);
                setPromotionMessage("");
              }
            }}
            className="data-[state=checked]:bg-primary scale-90"
          />
          <Label className="text-sm font-medium text-foreground whitespace-nowrap">Promoção</Label>
          {isPromotion && promotionMessage && (
            <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs">
              {promotionMessage}
            </Badge>
          )}
        </div>
      </div>

      {/* Row 2: Disponibilidade + Canais side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Disponibilidade */}
        <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-2">
          <Label className="text-xs font-semibold text-foreground">Disponibilidade</Label>
          <div className="space-y-1">
            {[
              { value: "always", label: "Sempre disponível" },
              { value: "paused", label: "Pausado", className: "text-destructive" },
              { value: "scheduled", label: "Horários específicos" },
            ].map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <div 
                  className={cn(
                    "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                    availability === opt.value ? "border-primary bg-primary" : "border-muted-foreground"
                  )}
                  onClick={() => setAvailability(opt.value as typeof availability)}
                >
                  {availability === opt.value && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                </div>
                <span className={cn("text-xs", opt.className)} onClick={() => setAvailability(opt.value as typeof availability)}>
                  {opt.label}
                </span>
              </label>
            ))}
          </div>

          {availability === "scheduled" && (
            <div className="mt-1 p-2 bg-background rounded-lg space-y-1.5 border border-border">
              {schedules.map((schedule, scheduleIndex) => (
                <div key={scheduleIndex} className="flex flex-wrap items-center gap-1.5">
                  <div className="flex gap-0.5">
                    {DAYS.map((day) => (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => toggleDay(scheduleIndex, day.key)}
                        className={cn(
                          "w-6 h-6 rounded-full text-[10px] font-medium transition-colors",
                          schedule.days.includes(day.key)
                            ? "bg-primary text-primary-foreground"
                            : "bg-card border border-border text-muted-foreground hover:border-primary"
                        )}
                        title={day.label}
                      >
                        {day.short}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <Input type="time" value={schedule.startTime} onChange={(e) => { const s = [...schedules]; s[scheduleIndex].startTime = e.target.value; setSchedules(s); }} className="w-[70px] h-7 text-[10px] border-border bg-card" />
                    <span className="text-[10px] text-muted-foreground">às</span>
                    <Input type="time" value={schedule.endTime} onChange={(e) => { const s = [...schedules]; s[scheduleIndex].endTime = e.target.value; setSchedules(s); }} className="w-[70px] h-7 text-[10px] border-border bg-card" />
                    {schedules.length > 1 && (
                      <button type="button" onClick={() => removeSchedule(scheduleIndex)} className="p-0.5 text-destructive hover:bg-destructive/10 rounded">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" onClick={addSchedule} className="flex items-center gap-1 text-primary hover:text-primary/80 text-[10px] font-medium">
                <Plus className="w-3 h-3" />
                Horário
              </button>
            </div>
          )}
        </div>

        {/* Canais de venda */}
        <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-2">
          <Label className="text-xs font-semibold text-foreground">Exibição por canais</Label>
          <div className="space-y-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={channels.all}
                onCheckedChange={(checked) => handleChannelChange("all", !!checked)}
                className="h-3.5 w-3.5 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <span className="text-xs text-foreground">Todos os canais</span>
            </label>
            <div className="ml-5 space-y-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={channels.pdv}
                  onCheckedChange={(checked) => handleChannelChange("pdv", !!checked)}
                  className="h-3 w-3 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <span className="text-[11px] text-foreground">PDV</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={channels.cardapioDigital}
                  onCheckedChange={(checked) => handleChannelChange("cardapioDigital", !!checked)}
                  className="h-3 w-3 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <span className="text-[11px] text-foreground">Cardápio Digital</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Promotion Modal
  const PromotionModal = (
    <Dialog open={showPromotionModal} onOpenChange={setShowPromotionModal}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">Definir Promoção</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-3">
          <p className="text-xs text-muted-foreground">
            Informe a porcentagem de desconto
          </p>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min="1"
              max="100"
              value={promotionPercent}
              onChange={(e) => setPromotionPercent(e.target.value)}
              placeholder="Ex: 10"
              className="flex-1"
              autoFocus
            />
            <span className="text-lg font-medium">%</span>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowPromotionModal(false);
              setPromotionPercent("");
            }}
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const percent = parseInt(promotionPercent);
              if (percent >= 1 && percent <= 100) {
                setIsPromotion(true);
                setPromotionMessage(`${percent}% OFF`);
                setShowPromotionModal(false);
                setPromotionPercent("");
              }
            }}
            disabled={!promotionPercent || parseInt(promotionPercent) < 1 || parseInt(promotionPercent) > 100}
          >
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-muted flex flex-col">
        <div className="bg-card border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded bg-muted-foreground/20 animate-pulse" />
            <div className="space-y-1">
              <div className="h-4 w-32 bg-muted-foreground/20 rounded animate-pulse" />
              <div className="h-3 w-48 bg-muted-foreground/10 rounded animate-pulse" />
            </div>
          </div>
        </div>
        <div className="flex-1 p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="h-10 bg-card rounded animate-pulse" />
            <div className="h-32 bg-card rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // This page is only for Pizza categories
  // All redirects are handled in useEffect above

  // Pizza mode
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button onClick={handleClose} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm font-semibold text-foreground">
              {editId ? "Editar categoria" : "Nova categoria"}
            </h1>
            <p className="text-xs text-muted-foreground">
              Gestor de cardápio › Categoria Pizza
            </p>
          </div>
        </div>
      </div>

      {/* Main Content - All sections */}
      <div className="flex-1 overflow-y-auto pb-20 bg-background">
        <div className="max-w-3xl mx-auto p-4 space-y-4">
          {/* Section 1: Categoria */}
          <div className="bg-card rounded-lg shadow-sm border border-border p-4">
            <h2 className="text-sm font-semibold text-foreground mb-4">1. Categoria</h2>
            {CategoryFormContent}
          </div>

          {/* Section 2: Tamanhos */}
          <div className="bg-card rounded-lg shadow-sm border border-border p-4">
            <h2 className="text-sm font-semibold text-foreground mb-4">2. Tamanhos</h2>
            <div className="space-y-3">
                <p className="text-xs text-muted-foreground mb-2">
                  Defina os tamanhos de pizza. Pressione Enter para adicionar novo tamanho.
                </p>

                {/* Header Labels */}
                <div className="flex items-center gap-3 text-xs text-muted-foreground px-8">
                  <span className="flex-1">Nome</span>
                  <span className="w-24">Preço Base</span>
                  <span className="w-20 text-center">Fatias</span>
                  <span className="w-24 text-center">Sabores</span>
                  <span className="w-28">Precificação</span>
                  <span className="w-10 text-center">Ativo</span>
                  <span className="w-8"></span>
                </div>

                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={pizzaSizes.map(s => s.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                      {pizzaSizes.map((size, index) => (
                        <CompactPizzaSizeItem
                          key={size.id}
                          size={size}
                          onUpdate={updatePizzaSize}
                          onIncrement={incrementValue}
                          onDecrement={decrementValue}
                          onRemove={removePizzaSize}
                          canRemove={pizzaSizes.length > 1}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                <button
                  type="button"
                  onClick={addPizzaSize}
                  className="flex items-center gap-1.5 text-primary hover:text-primary/80 text-sm font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar tamanho
                </button>
            </div>
          </div>

          {/* Section 3: Bordas */}
          <div className="bg-card rounded-lg shadow-sm border border-border p-4">
            <h2 className="text-sm font-semibold text-foreground mb-4">3. Bordas</h2>
            <div className="space-y-4">
                {/* Has Edges Toggle */}
                <div className="flex items-center gap-4">
                  <Label className="text-sm font-medium text-foreground">Tem bordas?</Label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasEdges === "yes" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasEdges("yes")}
                      >
                        {hasEdges === "yes" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Sim</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasEdges === "no" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasEdges("no")}
                      >
                        {hasEdges === "no" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Não</span>
                    </label>
                  </div>
                </div>

                {hasEdges === "no" && (
                  <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
                    A etapa de bordas será desativada automaticamente no fluxo de pedido.
                  </p>
                )}

                {hasEdges === "yes" && (
                  <>
                    {/* Required Toggle */}
                    <div className="flex items-center gap-4">
                      <Label className="text-xs text-muted-foreground">Bordas são:</Label>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              edgesRequired === "optional" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setEdgesRequired("optional")}
                          >
                            {edgesRequired === "optional" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Opcionais</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              edgesRequired === "required" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setEdgesRequired("required")}
                          >
                            {edgesRequired === "required" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Obrigatórias</span>
                        </label>
                      </div>
                    </div>

                    {/* Edges List */}
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleEdgeDragEnd}>
                      <SortableContext items={pizzaEdges.map(e => e.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-2">
                          {pizzaEdges.map((edge) => (
                            <CompactPizzaOptionItem
                              key={edge.id}
                              option={edge}
                              onUpdate={updatePizzaEdge}
                              onUpdatePrice={updateEdgePrice}
                              onRemove={removePizzaEdge}
                              canRemove={pizzaEdges.length > 1}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>

                    <button
                      type="button"
                      onClick={addPizzaEdge}
                      className="flex items-center gap-1.5 text-primary hover:text-primary/80 text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar borda
                    </button>
                  </>
                )}
            </div>
          </div>

          {/* Section 4: Massas */}
          <div className="bg-card rounded-lg shadow-sm border border-border p-4">
            <h2 className="text-sm font-semibold text-foreground mb-4">4. Massas</h2>
            <div className="space-y-4">
                {/* Has Doughs Toggle */}
                <div className="flex items-center gap-4">
                  <Label className="text-sm font-medium text-foreground">Tem massas?</Label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasDoughs === "yes" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasDoughs("yes")}
                      >
                        {hasDoughs === "yes" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Sim</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasDoughs === "no" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasDoughs("no")}
                      >
                        {hasDoughs === "no" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Não</span>
                    </label>
                  </div>
                </div>

                {hasDoughs === "no" && (
                  <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
                    A etapa de massas será desativada automaticamente no fluxo de pedido.
                  </p>
                )}

                {hasDoughs === "yes" && (
                  <>
                    {/* Required Toggle */}
                    <div className="flex items-center gap-4">
                      <Label className="text-xs text-muted-foreground">Massas são:</Label>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              doughsRequired === "optional" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setDoughsRequired("optional")}
                          >
                            {doughsRequired === "optional" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Opcionais</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              doughsRequired === "required" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setDoughsRequired("required")}
                          >
                            {doughsRequired === "required" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Obrigatórias</span>
                        </label>
                      </div>
                    </div>

                    {/* Doughs List */}
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDoughDragEnd}>
                      <SortableContext items={pizzaDoughs.map(d => d.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-2">
                          {pizzaDoughs.map((dough) => (
                            <CompactPizzaOptionItem
                              key={dough.id}
                              option={dough}
                              onUpdate={updatePizzaDough}
                              onUpdatePrice={updateDoughPrice}
                              onRemove={removePizzaDough}
                              canRemove={pizzaDoughs.length > 1}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>

                    <button
                      type="button"
                      onClick={addPizzaDough}
                      className="flex items-center gap-1.5 text-primary hover:text-primary/80 text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar massa
                    </button>
                  </>
                )}
            </div>
          </div>

          {/* Section 5: Adicionais */}
          <div className="bg-card rounded-lg shadow-sm border border-border p-4">
            <h2 className="text-sm font-semibold text-foreground mb-4">5. Adicionais</h2>
            <div className="space-y-4">
                {/* Has Extras Toggle */}
                <div className="flex items-center gap-4">
                  <Label className="text-sm font-medium text-foreground">Tem adicionais?</Label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasExtras === "yes" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasExtras("yes")}
                      >
                        {hasExtras === "yes" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Sim</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <div 
                        className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                          hasExtras === "no" ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                        onClick={() => setHasExtras("no")}
                      >
                        {hasExtras === "no" && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                      </div>
                      <span className="text-sm">Não</span>
                    </label>
                  </div>
                </div>

                {hasExtras === "yes" && (
                  <>
                    {/* Required + Min/Max */}
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-3">
                        <Label className="text-xs text-muted-foreground">Adicionais são:</Label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              extrasRequired === "optional" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setExtrasRequired("optional")}
                          >
                            {extrasRequired === "optional" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Opcionais</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors",
                              extrasRequired === "required" ? "border-primary bg-primary" : "border-muted-foreground"
                            )}
                            onClick={() => setExtrasRequired("required")}
                          >
                            {extrasRequired === "required" && <div className="w-1 h-1 rounded-full bg-primary-foreground" />}
                          </div>
                          <span className="text-xs">Obrigatórios</span>
                        </label>
                      </div>

                      {/* Min/Max */}
                      <div className="flex items-center gap-2">
                        <Label className="text-xs text-muted-foreground">Mín:</Label>
                        <Input
                          type="number"
                          min="0"
                          value={extrasMin}
                          onChange={(e) => setExtrasMin(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-14 h-7 text-xs text-center"
                        />
                        <Label className="text-xs text-muted-foreground">Máx:</Label>
                        <Input
                          type="number"
                          min="1"
                          value={extrasMax}
                          onChange={(e) => setExtrasMax(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-14 h-7 text-xs text-center"
                        />
                      </div>
                    </div>

                    {/* Extras List */}
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleExtrasDragEnd}>
                      <SortableContext items={pizzaExtras.map(e => e.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-2">
                          {pizzaExtras.map((extra) => (
                            <CompactPizzaOptionItem
                              key={extra.id}
                              option={extra}
                              onUpdate={updatePizzaExtra}
                              onUpdatePrice={updateExtraPrice}
                              onRemove={removePizzaExtra}
                              canRemove={pizzaExtras.length > 1}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>

                    <button
                      type="button"
                      onClick={addPizzaExtra}
                      className="flex items-center gap-1.5 text-primary hover:text-primary/80 text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar adicional
                    </button>
                  </>
                )}
            </div>
          </div>

          {/* Flow Steps Manager - only when editing existing category */}
          {editId && storeId && (
            <div className="bg-card rounded-lg shadow-sm border border-border p-4">
              <FlowStepsManager
                storeId={storeId}
                categoryId={editId}
                categoryType="pizza"
              />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-background dark:bg-card border-t border-border px-4 py-3 z-20">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          <Button
            variant="outline"
            onClick={handleClose}
            className="h-9 px-4 text-sm"
            disabled={loading}
          >
            Cancelar
          </Button>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handleSave(false)}
              disabled={loading || !name.trim()}
              className="h-9 px-4 text-sm border-primary text-primary hover:bg-primary/10"
            >
              {loading ? "Salvando..." : "Salvar"}
            </Button>
            <Button
              onClick={() => handleSave(true)}
              disabled={loading || !name.trim()}
              className="h-9 px-4 text-sm bg-primary hover:bg-primary/90"
            >
              {loading ? "Salvando..." : "Salvar e criar itens"}
            </Button>
          </div>
        </div>
      </div>

      {PromotionModal}
    </div>
  );
});

export default CategoryEditorPage;
