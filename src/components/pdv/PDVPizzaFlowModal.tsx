import { useState, useEffect, useCallback } from "react";
import { 
  X, Search, ChevronLeft, ChevronRight, Pizza, 
  Check, Star, Plus, Minus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/shared/lib/utils";
import { formatCurrency } from "@/shared/lib/formatters";
import type { PizzaFlavor, PizzaEdge, PizzaDough } from "@/hooks/usePDVProducts";

interface PDVPizzaFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  sizeName: string;
  sizeId: string;
  categoryId: string;
  maxFlavors: number;
  basePrice: number;
  loadFlavors: (sizeId: string, categoryId: string) => Promise<PizzaFlavor[]>;
  loadEdges: (sizeId: string, categoryId: string) => Promise<PizzaEdge[]>;
  loadDoughs: (sizeId: string, categoryId: string) => Promise<PizzaDough[]>;
  onConfirm: (data: PizzaOrderData) => void;
}

export interface PizzaOrderData {
  sizeName: string;
  sizeId: string;
  flavors: { id: string; name: string; price: number; surcharge: number }[];
  edge: { id: string; name: string; price: number } | null;
  dough: { id: string; name: string; price: number } | null;
  totalPrice: number;
  notes: string;
}

type FlowStep = "flavors" | "edge" | "dough" | "summary";

export function PDVPizzaFlowModal({
  isOpen,
  onClose,
  sizeName,
  sizeId,
  categoryId,
  maxFlavors,
  basePrice,
  loadFlavors,
  loadEdges,
  loadDoughs,
  onConfirm,
}: PDVPizzaFlowModalProps) {
  const [currentStep, setCurrentStep] = useState<FlowStep>("flavors");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [flavorFilter, setFlavorFilter] = useState<"all" | "salgada" | "doce">("all");
  
  // Data
  const [flavors, setFlavors] = useState<PizzaFlavor[]>([]);
  const [edges, setEdges] = useState<PizzaEdge[]>([]);
  const [doughs, setDoughs] = useState<PizzaDough[]>([]);
  
  // Selections
  const [selectedFlavors, setSelectedFlavors] = useState<PizzaFlavor[]>([]);
  const [selectedEdge, setSelectedEdge] = useState<PizzaEdge | null>(null);
  const [selectedDough, setSelectedDough] = useState<PizzaDough | null>(null);
  const [notes, setNotes] = useState("");

  // Load data when modal opens
  useEffect(() => {
    if (isOpen && sizeId && categoryId) {
      setLoading(true);
      Promise.all([
        loadFlavors(sizeId, categoryId),
        loadEdges(sizeId, categoryId),
        loadDoughs(sizeId, categoryId),
      ]).then(([flavorData, edgeData, doughData]) => {
        setFlavors(flavorData);
        setEdges(edgeData);
        setDoughs(doughData);
        setLoading(false);
      });
    }
  }, [isOpen, sizeId, categoryId, loadFlavors, loadEdges, loadDoughs]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCurrentStep("flavors");
      setSelectedFlavors([]);
      setSelectedEdge(null);
      setSelectedDough(null);
      setNotes("");
      setSearchQuery("");
      setFlavorFilter("all");
    }
  }, [isOpen]);

  // Calculate prices
  const flavorPrice = selectedFlavors.length > 0
    ? Math.max(...selectedFlavors.map(f => f.price))
    : 0;
  const surchargeTotal = selectedFlavors.reduce((sum, f) => sum + f.surcharge, 0);
  const edgePrice = selectedEdge?.price || 0;
  const doughPrice = selectedDough?.price || 0;
  const totalPrice = basePrice + flavorPrice + surchargeTotal + edgePrice + doughPrice;

  // Filtered flavors
  const filteredFlavors = flavors.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = flavorFilter === "all" || f.flavorType === flavorFilter;
    return matchesSearch && matchesType;
  });

  // Toggle flavor selection
  const toggleFlavor = (flavor: PizzaFlavor) => {
    setSelectedFlavors(prev => {
      const isSelected = prev.some(f => f.id === flavor.id);
      if (isSelected) {
        return prev.filter(f => f.id !== flavor.id);
      }
      if (prev.length >= maxFlavors) {
        // Replace oldest selection
        return [...prev.slice(1), flavor];
      }
      return [...prev, flavor];
    });
  };

  // Navigation
  const canGoNext = () => {
    if (currentStep === "flavors") return selectedFlavors.length > 0;
    return true;
  };

  const goNext = () => {
    if (currentStep === "flavors") {
      if (edges.length > 0) {
        setCurrentStep("edge");
      } else if (doughs.length > 0) {
        setCurrentStep("dough");
      } else {
        setCurrentStep("summary");
      }
    } else if (currentStep === "edge") {
      if (doughs.length > 0) {
        setCurrentStep("dough");
      } else {
        setCurrentStep("summary");
      }
    } else if (currentStep === "dough") {
      setCurrentStep("summary");
    }
  };

  const goBack = () => {
    if (currentStep === "summary") {
      if (doughs.length > 0) {
        setCurrentStep("dough");
      } else if (edges.length > 0) {
        setCurrentStep("edge");
      } else {
        setCurrentStep("flavors");
      }
    } else if (currentStep === "dough") {
      if (edges.length > 0) {
        setCurrentStep("edge");
      } else {
        setCurrentStep("flavors");
      }
    } else if (currentStep === "edge") {
      setCurrentStep("flavors");
    }
  };

  const handleConfirm = () => {
    onConfirm({
      sizeName,
      sizeId,
      flavors: selectedFlavors.map(f => ({
        id: f.id,
        name: f.name,
        price: f.price,
        surcharge: f.surcharge,
      })),
      edge: selectedEdge ? { id: selectedEdge.id, name: selectedEdge.name, price: selectedEdge.price } : null,
      dough: selectedDough ? { id: selectedDough.id, name: selectedDough.name, price: selectedDough.price } : null,
      totalPrice,
      notes,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="border-b bg-background px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" onClick={onClose}>
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>
          <div>
            <h2 className="font-bold text-base sm:text-lg flex items-center gap-1.5 sm:gap-2">
              <Pizza className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              <span className="truncate">Pizza {sizeName}</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {maxFlavors === 1 ? "1 sabor" : `até ${maxFlavors} sabores`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="text-right">
            <p className="text-[10px] sm:text-sm text-muted-foreground">Total</p>
            <p className="font-bold text-lg sm:text-xl text-primary">{formatCurrency(totalPrice)}</p>
          </div>
        </div>
      </div>

      {/* Progress steps - scrollable on mobile */}
      <div className="border-b bg-muted/30 px-2 sm:px-4 py-1.5 sm:py-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-max">
          <div className={cn(
            "flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full transition-colors whitespace-nowrap",
            currentStep === "flavors" ? "bg-primary text-primary-foreground" : 
            selectedFlavors.length > 0 ? "bg-primary/20 text-primary" : "text-muted-foreground"
          )}>
            {selectedFlavors.length > 0 && currentStep !== "flavors" && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
            <span>Sabores ({selectedFlavors.length}/{maxFlavors})</span>
          </div>
          
          {edges.length > 0 && (
            <>
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
              <div className={cn(
                "flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full transition-colors whitespace-nowrap",
                currentStep === "edge" ? "bg-primary text-primary-foreground" : 
                selectedEdge ? "bg-primary/20 text-primary" : "text-muted-foreground"
              )}>
                {selectedEdge && currentStep !== "edge" && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                <span>Borda</span>
              </div>
            </>
          )}
          
          {doughs.length > 0 && (
            <>
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
              <div className={cn(
                "flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full transition-colors whitespace-nowrap",
                currentStep === "dough" ? "bg-primary text-primary-foreground" : 
                selectedDough ? "bg-primary/20 text-primary" : "text-muted-foreground"
              )}>
                {selectedDough && currentStep !== "dough" && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                <span>Massa</span>
              </div>
            </>
          )}

          <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
          <div className={cn(
            "flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full transition-colors whitespace-nowrap",
            currentStep === "summary" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          )}>
            <span>Resumo</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-muted-foreground">Carregando opções...</span>
            </div>
          </div>
        ) : currentStep === "flavors" ? (
          <div className="h-full flex flex-col">
            {/* Search and filter */}
            <div className="p-2 sm:p-4 border-b space-y-2 sm:space-y-3">
              <div className="relative">
                <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar sabor..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm"
                />
              </div>
              
              <Tabs value={flavorFilter} onValueChange={v => setFlavorFilter(v as any)}>
                <TabsList className="w-full h-8 sm:h-9">
                  <TabsTrigger value="all" className="flex-1 text-xs sm:text-sm">Todos</TabsTrigger>
                  <TabsTrigger value="salgada" className="flex-1 text-xs sm:text-sm">Salgadas</TabsTrigger>
                  <TabsTrigger value="doce" className="flex-1 text-xs sm:text-sm">Doces</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Flavors grid - compact layout */}
            <ScrollArea className="flex-1 p-3">
              {filteredFlavors.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Pizza className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">Nenhum sabor encontrado</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                  {filteredFlavors.map(flavor => {
                    const isSelected = selectedFlavors.some(f => f.id === flavor.id);
                    return (
                      <button
                        key={flavor.id}
                        onClick={() => toggleFlavor(flavor)}
                        className={cn(
                          "relative flex flex-col p-2 rounded-lg border transition-all text-left active:scale-[0.98]",
                          isSelected
                            ? "border-primary bg-primary/10 ring-1 ring-primary"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        {isSelected && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-2.5 h-2.5 text-primary-foreground" />
                          </div>
                        )}

                        {flavor.isPremium && (
                          <Badge variant="secondary" className="absolute top-1 left-1 text-[8px] px-1 py-0">
                            <Star className="w-2 h-2 text-amber-500" />
                          </Badge>
                        )}

                        <p className="font-medium text-xs line-clamp-2 mb-1">{flavor.name}</p>

                        <div className="mt-auto flex items-center gap-1">
                          {flavor.price > 0 ? (
                            <span className="text-[11px] text-primary font-medium">
                              {formatCurrency(flavor.price)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground">Incluso</span>
                          )}
                          {flavor.surcharge > 0 && (
                            <span className="text-[9px] text-muted-foreground">
                              +{formatCurrency(flavor.surcharge)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        ) : currentStep === "edge" ? (
          <div className="h-full flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Escolha a borda</h3>
              <p className="text-sm text-muted-foreground">Opcional - selecione uma borda recheada</p>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-2 max-w-xl mx-auto">
                {/* No edge option */}
                <button
                  onClick={() => setSelectedEdge(null)}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all",
                    !selectedEdge
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    {!selectedEdge && (
                      <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-primary-foreground" />
                      </div>
                    )}
                    <span className="font-medium">Sem borda recheada</span>
                  </div>
                  <span className="text-muted-foreground">Grátis</span>
                </button>

                {edges.map(edge => (
                  <button
                    key={edge.id}
                    onClick={() => setSelectedEdge(edge)}
                    className={cn(
                      "w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all",
                      selectedEdge?.id === edge.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {selectedEdge?.id === edge.id && (
                        <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-primary-foreground" />
                        </div>
                      )}
                      <span className="font-medium">{edge.name}</span>
                    </div>
                    <span className="font-bold text-primary">
                      +{formatCurrency(edge.price)}
                    </span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        ) : currentStep === "dough" ? (
          <div className="h-full flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Escolha a massa</h3>
              <p className="text-sm text-muted-foreground">Opcional - selecione o tipo de massa</p>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-2 max-w-xl mx-auto">
                {/* No special dough option */}
                <button
                  onClick={() => setSelectedDough(null)}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all",
                    !selectedDough
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    {!selectedDough && (
                      <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-primary-foreground" />
                      </div>
                    )}
                    <span className="font-medium">Massa tradicional</span>
                  </div>
                  <span className="text-muted-foreground">Grátis</span>
                </button>

                {doughs.map(dough => (
                  <button
                    key={dough.id}
                    onClick={() => setSelectedDough(dough)}
                    className={cn(
                      "w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all",
                      selectedDough?.id === dough.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {selectedDough?.id === dough.id && (
                          <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-primary-foreground" />
                          </div>
                        )}
                        <span className="font-medium">{dough.name}</span>
                      </div>
                      {dough.description && (
                        <p className="text-sm text-muted-foreground ml-8 mt-1">{dough.description}</p>
                      )}
                    </div>
                    <span className="font-bold text-primary">
                      +{formatCurrency(dough.price)}
                    </span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        ) : (
          /* Summary step */
          <div className="h-full flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Resumo do pedido</h3>
              <p className="text-sm text-muted-foreground">Confira os itens selecionados</p>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="max-w-xl mx-auto space-y-4">
                {/* Size */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Pizza className="w-5 h-5 text-primary" />
                    <span className="font-medium">Pizza {sizeName}</span>
                  </div>
                  <span className="text-muted-foreground">{formatCurrency(basePrice)}</span>
                </div>

                {/* Flavors */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Sabores</h4>
                  {selectedFlavors.map(flavor => (
                    <div key={flavor.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <span>{flavor.name}</span>
                      <div className="flex items-center gap-2">
                        {flavor.surcharge > 0 && (
                          <Badge variant="outline" className="text-xs">
                            +{formatCurrency(flavor.surcharge)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {maxFlavors > 1 && (
                    <p className="text-xs text-muted-foreground">
                      Preço do maior sabor: {formatCurrency(flavorPrice)}
                    </p>
                  )}
                </div>

                {/* Edge */}
                {selectedEdge && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-muted-foreground">Borda</h4>
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <span>{selectedEdge.name}</span>
                      <span className="font-medium text-primary">
                        +{formatCurrency(selectedEdge.price)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Dough */}
                {selectedDough && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-muted-foreground">Massa</h4>
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <span>{selectedDough.name}</span>
                      <span className="font-medium text-primary">
                        +{formatCurrency(selectedDough.price)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Observações</h4>
                  <Input
                    placeholder="Ex: Sem cebola, bem assada..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>

                <Separator />

                {/* Total breakdown */}
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pizza {sizeName}</span>
                    <span>{formatCurrency(basePrice)}</span>
                  </div>
                  {flavorPrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sabor mais caro</span>
                      <span>+{formatCurrency(flavorPrice)}</span>
                    </div>
                  )}
                  {surchargeTotal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Adicionais sabores</span>
                      <span>+{formatCurrency(surchargeTotal)}</span>
                    </div>
                  )}
                  {edgePrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Borda</span>
                      <span>+{formatCurrency(edgePrice)}</span>
                    </div>
                  )}
                  {doughPrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Massa</span>
                      <span>+{formatCurrency(doughPrice)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between font-bold text-lg pt-2">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(totalPrice)}</span>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t bg-background p-2 sm:p-4 flex items-center justify-between gap-2">
        <Button 
          variant="outline" 
          onClick={currentStep === "flavors" ? onClose : goBack}
          className="gap-1 sm:gap-2 h-9 sm:h-10 px-2 sm:px-4 text-xs sm:text-sm"
        >
          <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden xs:inline">{currentStep === "flavors" ? "Cancelar" : "Voltar"}</span>
        </Button>

        <div className="hidden sm:flex items-center gap-2 flex-1 justify-center overflow-hidden">
          {selectedFlavors.length > 0 && currentStep === "flavors" && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground overflow-x-auto">
              {selectedFlavors.slice(0, 3).map((f) => (
                <Badge key={f.id} variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">
                  {f.name.length > 12 ? f.name.slice(0, 12) + "..." : f.name}
                </Badge>
              ))}
              {selectedFlavors.length > 3 && (
                <Badge variant="secondary" className="text-[10px] sm:text-xs">
                  +{selectedFlavors.length - 3}
                </Badge>
              )}
            </div>
          )}
        </div>

        {currentStep === "summary" ? (
          <Button onClick={handleConfirm} className="gap-1 sm:gap-2 h-9 sm:h-10 px-3 sm:px-6 text-xs sm:text-sm">
            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Adicionar</span>
          </Button>
        ) : (
          <Button 
            onClick={goNext} 
            disabled={!canGoNext()}
            className="gap-1 sm:gap-2 h-9 sm:h-10 px-3 sm:px-6 text-xs sm:text-sm"
          >
            <span>Próximo</span>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
