// Pizza Flavor Wizard Page - Using pizza_flavors table
import { useState, useEffect } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Star, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";

const PIZZA_FLAVOR_STEPS = [
  { id: 1, label: "Sabor" },
  { id: 2, label: "Preços" },
  { id: 3, label: "Disponibilidade" },
];

const FLAVOR_TYPES = [
  { value: "salgada", label: "🍕 Salgada", description: "Pizzas tradicionais salgadas" },
  { value: "doce", label: "🍫 Doce", description: "Pizzas doces para sobremesa" },
  { value: "especial", label: "⭐ Especial", description: "Sabores gourmet e premium" },
];

interface Category {
  id: string;
  name: string;
  category_type: string | null;
}

interface PizzaSizePrice {
  sizeId: string;
  sizeName: string;
  enabled: boolean;
  price: string;
  surcharge: string;
}

export default function PizzaFlavorWizard() {
  const navigate = useNavigate();
  const { profile, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const categoryId = searchParams.get('categoryId');
  const editId = searchParams.get('edit');
  
  const [loading, setLoading] = useState(false);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Form state - Step 1 (Sabor)
  const [selectedCategoryId, setSelectedCategoryId] = useState(categoryId || "");
  const [flavorName, setFlavorName] = useState("");
  const [description, setDescription] = useState("");
  const [flavorType, setFlavorType] = useState<"salgada" | "doce" | "especial">("salgada");
  const [isPremium, setIsPremium] = useState(false);
  
  // Form state - Step 2 (Preços por Tamanho)
  const [sizePrices, setSizePrices] = useState<PizzaSizePrice[]>([]);
  
  // Form state - Step 3 (Disponibilidade)
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!authLoading && profile?.store_id) loadData();
  }, [authLoading, profile?.store_id]);
  

  useEffect(() => {
    if (selectedCategoryId) {
      loadPizzaSizes(selectedCategoryId);
    }
  }, [selectedCategoryId]);

  useEffect(() => {
    if (editId && storeId) {
      loadFlavorForEdit(editId);
    }
  }, [editId, storeId]);

  const loadData = async () => {
    try {
      if (!profile?.store_id) return;
      setStoreId(profile.store_id);

      // Load pizza categories only
      const { data: cats } = await supabase
        .from("categories")
        .select("id, name, category_type")
        .eq("store_id", profile.store_id)
        .eq("category_type", "pizza")
        .order("display_order");

      setCategories((cats as Category[]) || []);

      // Auto-select first category or from URL
      if (categoryId) {
        setSelectedCategoryId(categoryId);
      } else if (cats && cats.length > 0) {
        setSelectedCategoryId(cats[0].id);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const loadPizzaSizes = async (catId: string) => {
    try {
      // Load pizza sizes for this category from the new table
      const { data: sizes } = await supabase
        .from("pizza_sizes")
        .select("id, name, base_price")
        .eq("category_id", catId)
        .eq("is_active", true)
        .order("display_order");

      if (sizes && sizes.length > 0) {
        setSizePrices(sizes.map(size => ({
          sizeId: size.id,
          sizeName: size.name,
          enabled: true,
          price: size.base_price?.toString() || "0",
          surcharge: "0",
        })));
      } else {
        setSizePrices([]);
        toast.info("Configure os tamanhos na categoria antes de adicionar sabores");
      }
    } catch (error) {
      console.error("Error loading pizza sizes:", error);
      setSizePrices([]);
    }
  };

  const loadFlavorForEdit = async (flavorId: string) => {
    try {
      // Load flavor data
      const { data: flavor } = await supabase
        .from("pizza_flavors")
        .select("*")
        .eq("id", flavorId)
        .single();

      if (flavor) {
        setSelectedCategoryId(flavor.category_id);
        setFlavorName(flavor.name);
        setDescription(flavor.description || "");
        
        setFlavorType(flavor.flavor_type as any || "salgada");
        setIsPremium(flavor.is_premium || false);
        setIsActive(flavor.is_active);

        // Load prices for this flavor
        const { data: prices } = await supabase
          .from("item_prices")
          .select("*")
          .eq("item_id", flavorId)
          .eq("item_type", "flavor");

        if (prices && prices.length > 0) {
          setSizePrices(prev => prev.map(sp => {
            const existingPrice = prices.find(p => p.size_id === sp.sizeId);
            if (existingPrice) {
              return {
                ...sp,
                enabled: existingPrice.is_available ?? true,
                price: existingPrice.price?.toString() || "0",
                surcharge: existingPrice.surcharge?.toString() || "0",
              };
            }
            return sp;
          }));
        }
      }
    } catch (error) {
      console.error("Error loading flavor for edit:", error);
    }
  };


  const updateSizePrice = (sizeId: string, field: "enabled" | "price" | "surcharge", value: any) => {
    setSizePrices(prev => prev.map(s => 
      s.sizeId === sizeId ? { ...s, [field]: value } : s
    ));
  };

  const formatCurrency = (value: string) => {
    const numericValue = value.replace(/\D/g, "");
    const number = parseInt(numericValue || "0", 10) / 100;
    return number.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const handlePriceChange = (sizeId: string, field: "price" | "surcharge", inputValue: string) => {
    const numericValue = inputValue.replace(/\D/g, "");
    updateSizePrice(sizeId, field, numericValue);
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!flavorName.trim()) {
        toast.error("Nome do sabor é obrigatório");
        return;
      }
      if (!selectedCategoryId) {
        toast.error("Selecione uma categoria");
        return;
      }
    }
    if (currentStep === 2) {
      const enabledSizes = sizePrices.filter(s => s.enabled);
      if (enabledSizes.length === 0) {
        toast.error("Ative pelo menos um tamanho");
        return;
      }
    }
    if (currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSave();
    }
  };

  const handleSave = async () => {
    if (!storeId || !selectedCategoryId || !flavorName.trim()) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }

    setLoading(true);
    try {

      let flavorId: string;

      if (editId) {
        // Update existing flavor
        const { error } = await supabase
          .from("pizza_flavors")
          .update({
            name: flavorName,
            description: description || null,
            image_url: null,
            flavor_type: flavorType,
            is_premium: isPremium,
            is_active: isActive,
          })
          .eq("id", editId);

        if (error) throw error;
        flavorId = editId;

        // Delete existing prices
        await supabase
          .from("item_prices")
          .delete()
          .eq("item_id", editId)
          .eq("item_type", "flavor");
      } else {
        // Create new flavor
        const { data, error } = await supabase
          .from("pizza_flavors")
          .insert({
            store_id: storeId,
            category_id: selectedCategoryId,
            name: flavorName,
            description: description || null,
            image_url: null,
            flavor_type: flavorType,
            is_premium: isPremium,
            is_active: isActive,
          })
          .select("id")
          .single();

        if (error) throw error;
        flavorId = data.id;
      }

      // Insert flavor prices
      const enabledSizes = sizePrices.filter(s => s.enabled);
      if (enabledSizes.length > 0) {
        const priceRecords = enabledSizes.map(sp => ({
          item_id: flavorId,
          item_type: "flavor" as const,
          size_id: sp.sizeId,
          price: parseInt(sp.price || "0") / 100,
          surcharge: parseInt(sp.surcharge || "0") / 100,
          is_available: true,
          store_id: storeId,
        }));

        const { error: pricesError } = await supabase
          .from("item_prices")
          .insert(priceRecords);

        if (pricesError) throw pricesError;
      }

      toast.success(editId ? "Sabor atualizado!" : "Sabor criado com sucesso!");
      navigate("/dashboard/products");
    } catch (error: any) {
      console.error("Error saving flavor:", error);
      toast.error(error.message || "Erro ao salvar sabor");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => navigate("/dashboard/products");

  return (
    <div className="min-h-screen bg-muted/50 flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-semibold text-foreground">
              {editId ? "Editar Sabor" : "Novo Sabor de Pizza"}
            </h1>
          </div>
        </div>
      </div>

      {/* Main Content with Sidebar */}
      <div className="flex-1 flex">
        {/* Sidebar Steps */}
        <div className="w-56 bg-card border-r border-border p-4">
          <div className="space-y-1">
            {PIZZA_FLAVOR_STEPS.map((step) => {
              const isCompleted = step.id < currentStep;
              const isCurrent = step.id === currentStep;
              const isDisabled = step.id > currentStep;
              
              return (
                <button
                  key={step.id}
                  onClick={() => {
                    if (step.id <= currentStep) {
                      setCurrentStep(step.id);
                    }
                  }}
                  disabled={isDisabled}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors text-left",
                    isCurrent
                      ? "bg-primary/10 text-primary border border-primary"
                      : isCompleted
                        ? "text-foreground hover:bg-muted cursor-pointer"
                        : "text-muted-foreground cursor-not-allowed"
                  )}
                >
                  <span>{step.id}.</span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto pb-24">
          <div className="max-w-4xl mx-auto p-6">
            <div className="bg-card rounded-lg shadow-sm border border-border p-6">
              {/* Step 1 - Sabor */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">1. Informações do Sabor</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Defina nome, descrição e tipo do sabor
                    </p>
                  </div>

                  <div className="flex gap-8">
                    {/* Left Column - Form Fields */}
                    <div className="flex-1 space-y-5">
                      {/* Categoria */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          Categoria <span className="text-red-500">*</span>
                        </Label>
                        <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                          <SelectTrigger className="h-10 border-border bg-card">
                            <SelectValue placeholder="Selecione uma categoria" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map(cat => (
                              <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Nome do sabor */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          Nome do sabor <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={flavorName}
                          onChange={(e) => setFlavorName(e.target.value)}
                          placeholder="Ex.: Calabresa, 4 Queijos, Frango com Catupiry etc."
                          className="h-10 border-border bg-card text-foreground placeholder:text-muted-foreground"
                          maxLength={100}
                        />
                        <span className="text-xs text-muted-foreground">{flavorName.length}/100</span>
                      </div>

                      {/* Descrição */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Descrição (ingredientes)</Label>
                        <Textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Ex.: Molho, mussarela, calabresa, cebola, orégano e azeite."
                          className="min-h-[80px] border-border bg-card text-foreground placeholder:text-muted-foreground resize-none"
                          maxLength={500}
                        />
                        <span className="text-xs text-muted-foreground">{description.length}/500</span>
                      </div>

                      {/* Tipo do Sabor */}
                      <div className="space-y-3">
                        <Label className="text-sm font-medium text-foreground">Tipo de Sabor</Label>
                        <div className="grid grid-cols-3 gap-3">
                          {FLAVOR_TYPES.map((type) => (
                            <button
                              key={type.value}
                              onClick={() => setFlavorType(type.value as any)}
                              className={cn(
                                "p-3 rounded-lg border-2 text-left transition-all",
                                flavorType === type.value
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              <div className="text-lg mb-1">{type.label}</div>
                              <div className="text-xs text-muted-foreground">{type.description}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Sabor Premium */}
                      <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                        <Switch
                          checked={isPremium}
                          onCheckedChange={setIsPremium}
                          className="data-[state=checked]:bg-amber-500"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Star className="w-4 h-4 text-amber-500" />
                            <span className="text-sm font-medium text-foreground">Sabor Premium</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Sabores premium podem ter um acréscimo no preço
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2 - Preços por Tamanho */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">2. Preços por Tamanho</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Defina o preço deste sabor em cada tamanho de pizza
                    </p>
                  </div>

                  {sizePrices.length === 0 ? (
                    <div className="text-center py-12 bg-muted rounded-lg">
                      <div className="text-4xl mb-3">⚠️</div>
                      <p className="text-foreground font-medium">Nenhum tamanho cadastrado</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Configure os tamanhos na categoria primeiro
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => navigate(`/dashboard/category?edit=${selectedCategoryId}`)}
                      >
                        Ir para Categoria
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sizePrices.map((sp) => (
                        <div 
                          key={sp.sizeId} 
                          className={cn(
                            "flex items-center gap-4 p-4 rounded-lg border transition-colors",
                            sp.enabled 
                              ? "bg-card border-border" 
                              : "bg-muted/50 border-border"
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-[140px]">
                            <Checkbox
                              checked={sp.enabled}
                              onCheckedChange={(checked) => updateSizePrice(sp.sizeId, "enabled", !!checked)}
                              className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                            <span className={cn(
                              "text-sm font-medium",
                              sp.enabled ? "text-foreground" : "text-muted-foreground"
                            )}>
                              {sp.sizeName}
                            </span>
                          </div>

                          {/* Preço */}
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Preço</Label>
                            <div className="flex items-center h-10 border border-border rounded-md bg-card overflow-hidden">
                              <input
                                type="text"
                                value={formatCurrency(sp.price)}
                                onChange={(e) => handlePriceChange(sp.sizeId, "price", e.target.value)}
                                disabled={!sp.enabled}
                                placeholder="R$ 0,00"
                                className="w-28 px-3 text-sm h-full bg-transparent outline-none disabled:bg-muted disabled:text-muted-foreground"
                              />
                              <div className="h-full w-10 flex items-center justify-center border-l border-border bg-muted">
                                <DollarSign className="w-4 h-4 text-muted-foreground" />
                              </div>
                            </div>
                          </div>

                          {/* Acréscimo (para premium) */}
                          {isPremium && (
                            <div className="space-y-1">
                              <Label className="text-xs text-amber-600">Acréscimo Premium</Label>
                              <div className="flex items-center h-10 border border-amber-200 dark:border-amber-800 rounded-md bg-amber-50 dark:bg-amber-950/30 overflow-hidden">
                                <input
                                  type="text"
                                  value={formatCurrency(sp.surcharge)}
                                  onChange={(e) => handlePriceChange(sp.sizeId, "surcharge", e.target.value)}
                                  disabled={!sp.enabled}
                                  placeholder="R$ 0,00"
                                  className="w-28 px-3 text-sm h-full bg-transparent outline-none disabled:bg-muted disabled:text-muted-foreground"
                                />
                                <div className="h-full w-10 flex items-center justify-center border-l border-amber-200 dark:border-amber-800 bg-amber-100 dark:bg-amber-900/30">
                                  <Star className="w-4 h-4 text-amber-600" />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {isPremium && sizePrices.length > 0 && (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="flex items-start gap-3">
                        <Star className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-amber-800">Acréscimo Premium</p>
                          <p className="text-xs text-amber-700 mt-1">
                            O acréscimo é adicionado quando o cliente escolhe este sabor junto com outros sabores normais.
                            Por exemplo: se o cliente pedir meia Calabresa (normal) e meia Camarão (premium), 
                            o acréscimo do Camarão será somado ao valor final.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3 - Disponibilidade */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">3. Disponibilidade</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Defina se este sabor está disponível no cardápio
                    </p>
                  </div>

                  <div className="space-y-3">
                    <label 
                      className={cn(
                        "flex items-start gap-3 cursor-pointer p-4 rounded-lg border-2 transition-colors",
                        isActive ? "border-primary bg-primary/10" : "border-border"
                      )}
                      onClick={() => setIsActive(true)}
                    >
                      <div 
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 transition-colors",
                          isActive ? "border-primary bg-primary" : "border-muted-foreground"
                        )}
                      >
                        {isActive && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm text-foreground">✅ Disponível</p>
                        <p className="text-xs text-muted-foreground">
                          O sabor aparecerá no cardápio para os clientes
                        </p>
                      </div>
                    </label>

                    <label 
                      className={cn(
                        "flex items-start gap-3 cursor-pointer p-4 rounded-lg border-2 transition-colors",
                        !isActive ? "border-destructive bg-destructive/10" : "border-border"
                      )}
                      onClick={() => setIsActive(false)}
                    >
                      <div 
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 transition-colors",
                          !isActive ? "border-destructive bg-destructive" : "border-muted-foreground"
                        )}
                      >
                        {!isActive && <div className="w-2 h-2 rounded-full bg-destructive-foreground" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm text-destructive">⏸️ Pausado / Esgotado</p>
                        <p className="text-xs text-muted-foreground">
                          O sabor não aparecerá no cardápio
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Summary */}
                   <div className="p-4 bg-muted rounded-lg border border-border">
                    <h3 className="font-medium text-foreground mb-3">Resumo do Sabor</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Nome:</span>
                        <span className="font-medium text-foreground">{flavorName || "-"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tipo:</span>
                        <span className="font-medium text-foreground">
                          {FLAVOR_TYPES.find(t => t.value === flavorType)?.label || "-"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Premium:</span>
                        <span className={cn("font-medium", isPremium ? "text-amber-600" : "text-foreground")}>
                          {isPremium ? "Sim ⭐" : "Não"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tamanhos ativos:</span>
                        <span className="font-medium text-foreground">
                          {sizePrices.filter(s => s.enabled).length} de {sizePrices.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-6 py-4">
        <div className="max-w-4xl mx-auto flex justify-between">
          <Button
            variant="outline"
            onClick={() => currentStep > 1 ? setCurrentStep(prev => prev - 1) : handleClose()}
            className="px-6"
          >
            {currentStep > 1 ? "Voltar" : "Cancelar"}
          </Button>
          <Button
            onClick={handleNext}
            disabled={loading}
            className="px-8"
          >
            {currentStep === 3 ? (loading ? "Salvando..." : "Salvar Sabor") : "Avançar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
