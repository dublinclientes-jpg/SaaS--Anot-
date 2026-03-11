/**
 * CategoryModelSelector - Professional Business Model Selection
 * Inspired by Anota AI's guided flow
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Pizza, 
  Package, 
  IceCream,
  Sandwich,
  Coffee,
  GlassWater,
  ChevronRight,
  Sparkles,
  UtensilsCrossed,
  CakeSlice,
  ArrowLeft,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

interface CategoryModelSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Business model definitions
const BUSINESS_MODELS = [
  {
    id: "pizza",
    label: "Pizzaria",
    description: "Tamanhos, sabores, bordas e massas personalizáveis",
    icon: Pizza,
    color: "text-orange-600",
    bgGradient: "from-orange-50 to-orange-100",
    borderColor: "border-orange-200 hover:border-orange-400",
    categoryType: "pizza" as const,
    templates: null, // Goes directly to editor
  },
  {
    id: "standard",
    label: "Montáveis",
    description: "Produtos personalizáveis com opções de escolha",
    icon: Sandwich,
    color: "text-amber-600",
    bgGradient: "from-amber-50 to-amber-100",
    borderColor: "border-amber-200 hover:border-amber-400",
    categoryType: "standard" as const,
    templates: [
      { 
        id: "acaiteria", 
        name: "Açaíteria", 
        icon: IceCream, 
        description: "Açaí, cremes, frutas e complementos",
        features: ["Tamanhos", "Cremes base", "Frutas", "Complementos", "Caldas"]
      },
      { 
        id: "hamburgueria", 
        name: "Hamburgueria", 
        icon: Sandwich, 
        description: "Hambúrgueres com carnes, queijos e adicionais",
        features: ["Ponto da carne", "Queijos", "Adicionais", "Molhos", "Remover itens"]
      },
      { 
        id: "sorveteria", 
        name: "Sorveteria", 
        icon: CakeSlice, 
        description: "Sorvetes com sabores e coberturas",
        features: ["Recipientes", "Sabores", "Coberturas", "Complementos"]
      },
      { 
        id: "lanchonete", 
        name: "Lanchonete", 
        icon: Coffee, 
        description: "Salgados, cafés e lanches rápidos",
        features: ["Produtos", "Tamanhos", "Adicionais", "Combos"]
      },
      { 
        id: "restaurante", 
        name: "Restaurante", 
        icon: UtensilsCrossed, 
        description: "Pratos, porções e refeições",
        features: ["Pratos", "Acompanhamentos", "Porções", "Sobremesas"]
      },
      { 
        id: "personalizado", 
        name: "Personalizado", 
        icon: Sparkles, 
        description: "Configure do zero como preferir",
        features: ["Total liberdade de configuração"]
      },
    ],
  },
  {
    id: "beverages",
    label: "Bebidas",
    description: "Refrigerantes, sucos, cervejas e drinks",
    icon: GlassWater,
    color: "text-blue-600",
    bgGradient: "from-blue-50 to-blue-100",
    borderColor: "border-blue-200 hover:border-blue-400",
    categoryType: "beverages" as const,
    templates: null,
  },
];

export function CategoryModelSelector({ open, onOpenChange }: CategoryModelSelectorProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState<"model" | "template">("model");
  const [selectedModel, setSelectedModel] = useState<typeof BUSINESS_MODELS[0] | null>(null);

  const handleSelectModel = (model: typeof BUSINESS_MODELS[0]) => {
    if (model.templates) {
      setSelectedModel(model);
      setStep("template");
    } else {
      onOpenChange(false);
      // Unified route for all category types
      navigate(`/dashboard/category/new?model=${model.categoryType}`);
      resetState();
    }
  };

  const handleSelectTemplate = (templateId: string) => {
    onOpenChange(false);
    navigate(`/dashboard/category/new?model=standard&template=${templateId}`);
    resetState();
  };

  const handleBack = () => {
    setStep("model");
    setSelectedModel(null);
  };

  const resetState = () => {
    setTimeout(() => {
      setStep("model");
      setSelectedModel(null);
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) resetState();
    }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {step === "template" ? (
              <span className="flex items-center gap-2">
                <button
                  onClick={handleBack}
                  className="p-1 hover:bg-muted rounded-md transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                Escolha o tipo de negócio
              </span>
            ) : (
              "Nova Categoria"
            )}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {step === "template" 
              ? "Selecione um template pré-configurado para agilizar a criação"
              : "Escolha o modelo ideal para seu cardápio"
            }
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          {/* Step 1: Model Selection */}
          {step === "model" && (
            <div className="grid gap-3">
              {BUSINESS_MODELS.map((model) => {
                const Icon = model.icon;
                return (
                  <button
                    key={model.id}
                    onClick={() => handleSelectModel(model)}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left",
                      "bg-gradient-to-r",
                      model.bgGradient,
                      model.borderColor
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center",
                      "bg-white/80 shadow-sm",
                      model.color
                    )}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground">{model.label}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {model.description}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 2: Template Selection */}
          {step === "template" && selectedModel?.templates && (
            <div className="grid grid-cols-2 gap-3">
              {selectedModel.templates.map((template) => {
                const Icon = template.icon;
                return (
                  <button
                    key={template.id}
                    onClick={() => handleSelectTemplate(template.id)}
                    className={cn(
                      "flex flex-col p-4 rounded-xl border-2 transition-all text-left",
                      "bg-gradient-to-br from-background to-muted/30",
                      "border-border hover:border-primary/50 hover:shadow-md",
                      "group"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center mb-3",
                      "bg-primary/10 text-primary",
                      "group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h4 className="font-semibold text-sm">{template.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {template.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {template.features.slice(0, 3).map((feature, i) => (
                        <span 
                          key={i}
                          className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground"
                        >
                          {feature}
                        </span>
                      ))}
                      {template.features.length > 3 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                          +{template.features.length - 3}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
