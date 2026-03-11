import { useState, useEffect } from "react";
import { 
  Sparkles, 
  ChevronRight, 
  ChevronLeft,
  Check,
  ChevronDown
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";

interface Category {
  id: string;
  name: string;
  icon: string | null;
  category_type: string | null;
}

interface UpsellModal {
  id: string;
  name: string;
  modal_type: string;
  trigger_category_id: string | null;
  target_category_id: string | null;
  title: string;
  description: string | null;
  is_active: boolean;
  show_quick_add: boolean;
  max_products: number;
  display_order: number;
  button_text?: string | null;
  button_color?: string | null;
  secondary_button_text?: string | null;
  icon?: string | null;
}

interface UpsellModalWizardProps {
  open: boolean;
  onClose: () => void;
  modal: UpsellModal | null;
  categories: Category[];
  storeId: string;
}

// Templates pré-definidos com configurações completas
const MODAL_TEMPLATES = [
  { 
    id: "drink", 
    label: "Bebidas", 
    icon: "🥤", 
    color: "bg-emerald-500",
    description: "Sugere bebidas após adicionar um item",
    defaultTitle: "Que tal uma bebida gelada? 😎",
    defaultDescription: "Complete sua experiência com uma bebida refrescante!",
    defaultButtonText: "Escolher Bebida",
    defaultButtonColor: "#22c55e",
    defaultSecondaryText: "Sem Bebida",
    defaultIcon: "🥤",
  },
  { 
    id: "edge", 
    label: "Bordas", 
    icon: "🧀", 
    color: "bg-orange-500",
    description: "Oferece bordas recheadas para pizzas",
    defaultTitle: "Quer deixar sua pizza ainda melhor? 🍕",
    defaultDescription: "Escolha uma borda recheada deliciosa!",
    defaultButtonText: "Escolher Borda",
    defaultButtonColor: "#f97316",
    defaultSecondaryText: "Sem Borda",
    defaultIcon: "🧀",
  },
  { 
    id: "dough", 
    label: "Massas", 
    icon: "🍞", 
    color: "bg-amber-600",
    description: "Oferece opções de massa para pizzas",
    defaultTitle: "Escolha sua massa favorita 🍞",
    defaultDescription: "Massa tradicional, integral ou especial!",
    defaultButtonText: "Escolher Massa",
    defaultButtonColor: "#d97706",
    defaultSecondaryText: "Massa Tradicional",
    defaultIcon: "🍞",
  },
  { 
    id: "additional", 
    label: "Adicionais", 
    icon: "➕", 
    color: "bg-blue-500",
    description: "Sugere itens adicionais ao produto",
    defaultTitle: "Deseja adicionar algo mais? ✨",
    defaultDescription: "Turbine seu pedido com ingredientes extras!",
    defaultButtonText: "Ver Adicionais",
    defaultButtonColor: "#3b82f6",
    defaultSecondaryText: "Não, obrigado",
    defaultIcon: "➕",
  },
  { 
    id: "combo", 
    label: "Modal Casado", 
    icon: "🎁", 
    color: "bg-purple-500",
    description: "Agrupa bordas, massas, adicionais e bebidas",
    defaultTitle: "Complete seu pedido! 🎉",
    defaultDescription: "Escolha as opções para deixar seu pedido perfeito!",
    defaultButtonText: "Ver Opções",
    defaultButtonColor: "#a855f7",
    defaultSecondaryText: "Continuar",
    defaultIcon: "🎁",
  },
  { 
    id: "custom", 
    label: "Personalizado", 
    icon: "✨", 
    color: "bg-gray-500",
    description: "Crie um modal totalmente personalizado",
    defaultTitle: "Deseja mais alguma coisa? 🎉",
    defaultDescription: "Aproveite para completar seu pedido!",
    defaultButtonText: "Ver Opções",
    defaultButtonColor: "#6b7280",
    defaultSecondaryText: "Não, obrigado",
    defaultIcon: "✨",
  },
];

// Opções disponíveis para o Modal Casado
const COMBO_OPTIONS = [
  { id: "edges", label: "Bordas", icon: "🧀", description: "Bordas recheadas" },
  { id: "doughs", label: "Massas", icon: "🍞", description: "Tipos de massa" },
  { id: "additionals", label: "Adicionais", icon: "➕", description: "Ingredientes extras" },
  { id: "drinks", label: "Bebidas", icon: "🥤", description: "Bebidas para acompanhar" },
];

// Removed "all" option - now only specific categories are allowed

interface ComboSelection {
  categoryId: string;
  options: string[]; // ["edges", "doughs", "additionals", "drinks"]
}

type WizardStep = "trigger" | "template" | "combo_options" | "settings";

export function UpsellModalWizard({
  open,
  onClose,
  modal,
  categories,
  storeId,
}: UpsellModalWizardProps) {
  const [step, setStep] = useState<WizardStep>("trigger");
  const [saving, setSaving] = useState(false);
  
  // Form state
  // triggerType is now always "specific" - removed "all" option
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("drink");
  const [comboSelections, setComboSelections] = useState<ComboSelection[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    name: "",
    title: "Deseja mais alguma coisa? 🎉",
    description: "Aproveite para completar seu pedido!",
    is_active: true,
    show_quick_add: true,
    button_text: "Ver Opções",
    button_color: "#22c55e",
    secondary_button_text: "Não, obrigado",
    icon: "✨",
  });

  // Initialize for editing
  useEffect(() => {
    if (modal) {
      setSelectedTemplate(modal.modal_type || "custom");
      setSelectedCategories(modal.trigger_category_id ? [modal.trigger_category_id] : []);
      setFormData({
        name: modal.name,
        title: modal.title,
        description: modal.description || "",
        is_active: modal.is_active,
        show_quick_add: modal.show_quick_add,
        button_text: modal.button_text || "Ver Opções",
        button_color: modal.button_color || "#22c55e",
        secondary_button_text: modal.secondary_button_text || "Não, obrigado",
        icon: modal.icon || "✨",
      });
      // Go to settings when editing
      setStep("settings");
    } else {
      // Reset for new modal
      setStep("trigger");
      setSelectedTemplate("drink");
      setSelectedCategories([]);
      setComboSelections([]);
      setExpandedCategories([]);
      setFormData({
        name: "",
        title: "Deseja mais alguma coisa? 🎉",
        description: "Aproveite para completar seu pedido!",
        is_active: true,
        show_quick_add: true,
        button_text: "Ver Opções",
        button_color: "#22c55e",
        secondary_button_text: "Não, obrigado",
        icon: "✨",
      });
    }
  }, [modal, open]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = MODAL_TEMPLATES.find(t => t.id === templateId);
    if (template) {
      setFormData(prev => ({
        ...prev,
        name: template.label,
        title: template.defaultTitle,
        description: template.defaultDescription,
        button_text: template.defaultButtonText,
        button_color: template.defaultButtonColor,
        secondary_button_text: template.defaultSecondaryText,
        icon: template.defaultIcon,
      }));
    }
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const toggleCategoryExpand = (categoryId: string) => {
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const toggleComboOption = (categoryId: string, optionId: string) => {
    setComboSelections(prev => {
      const existing = prev.find(s => s.categoryId === categoryId);
      if (existing) {
        const newOptions = existing.options.includes(optionId)
          ? existing.options.filter(o => o !== optionId)
          : [...existing.options, optionId];
        
        if (newOptions.length === 0) {
          return prev.filter(s => s.categoryId !== categoryId);
        }
        return prev.map(s => 
          s.categoryId === categoryId ? { ...s, options: newOptions } : s
        );
      } else {
        return [...prev, { categoryId, options: [optionId] }];
      }
    });
  };

  const isCategorySelected = (categoryId: string) => {
    return comboSelections.some(s => s.categoryId === categoryId && s.options.length > 0);
  };

  const isOptionSelected = (categoryId: string, optionId: string) => {
    const selection = comboSelections.find(s => s.categoryId === categoryId);
    return selection?.options.includes(optionId) || false;
  };

  const getSteps = (): WizardStep[] => {
    if (selectedTemplate === "combo") {
      return ["trigger", "template", "combo_options", "settings"];
    }
    return ["trigger", "template", "settings"];
  };

  const handleNext = () => {
    const steps = getSteps();
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1]);
    }
  };

  const handleBack = () => {
    const steps = getSteps();
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1]);
    }
  };

  const canProceedFromTrigger = () => {
    return selectedCategories.length > 0;
  };

  const canProceedFromComboOptions = () => {
    return comboSelections.length > 0 && comboSelections.some(s => s.options.length > 0);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Informe o nome do modal");
      return;
    }

    if (selectedCategories.length === 0) {
      toast.error("Selecione ao menos uma categoria");
      return;
    }

    if (selectedTemplate === "combo" && !canProceedFromComboOptions()) {
      toast.error("Selecione ao menos uma opção para o Modal Casado");
      return;
    }

    setSaving(true);

    try {
      // Build combo config if needed
      const comboConfig = selectedTemplate === "combo" ? JSON.stringify(comboSelections) : null;

      const baseData = {
        store_id: storeId,
        name: formData.name.trim(),
        modal_type: selectedTemplate,
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        is_active: formData.is_active,
        show_quick_add: formData.show_quick_add,
        max_products: 4, // Default, not used but required by schema
        button_text: formData.button_text.trim(),
        button_color: formData.button_color,
        secondary_button_text: formData.secondary_button_text.trim(),
        icon: formData.icon,
      };

      if (modal) {
        const { error } = await supabase
          .from("upsell_modals")
          .update({
            ...baseData,
            trigger_category_id: selectedCategories[0],
            target_category_id: null,
          })
          .eq("id", modal.id);

        if (error) throw error;
        toast.success("Modal atualizado!");
      } else {
        if (selectedCategories.length === 1) {
          // Single modal for specific category
          const { error } = await supabase
            .from("upsell_modals")
            .insert({
              ...baseData,
              trigger_category_id: selectedCategories[0],
              target_category_id: null,
            });
          if (error) throw error;
        } else {
          // Create multiple modals for each category
          const modalsToCreate = selectedCategories.map((catId) => ({
            ...baseData,
            trigger_category_id: catId,
            target_category_id: null,
            name: `${formData.name.trim()} - ${categories.find(c => c.id === catId)?.name || ""}`,
          }));
          
          const { error } = await supabase
            .from("upsell_modals")
            .insert(modalsToCreate);
          if (error) throw error;
        }
        
        const count = selectedCategories.length;
        toast.success(`Modal${count > 1 ? 's' : ''} criado${count > 1 ? 's' : ''}!`);
      }

      onClose();
    } catch (error) {
      console.error("Error saving modal:", error);
      toast.error("Erro ao salvar modal");
    } finally {
      setSaving(false);
    }
  };

  const currentTemplate = MODAL_TEMPLATES.find(t => t.id === selectedTemplate);
  const steps = getSteps();
  const currentStepIndex = steps.indexOf(step);

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-4">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className={cn(
            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
            step === s 
              ? "bg-primary text-primary-foreground" 
              : currentStepIndex > i
                ? "bg-primary/20 text-primary"
                : "bg-muted text-muted-foreground"
          )}>
            {currentStepIndex > i ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              i + 1
            )}
          </div>
          {i < steps.length - 1 && (
            <div className={cn(
              "w-8 h-0.5 mx-1",
              currentStepIndex > i 
                ? "bg-primary/50" 
                : "bg-muted"
            )} />
          )}
        </div>
      ))}
    </div>
  );

  const renderTriggerStep = () => (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <h3 className="font-medium text-sm">Selecione a categoria</h3>
        <p className="text-xs text-muted-foreground">
          Escolha uma ou mais categorias para disparar o modal
        </p>
      </div>

      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
        {categories.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            Nenhuma categoria ativa no cardápio
          </div>
        ) : (
          categories.map((category) => (
            <label
              key={category.id}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all",
                selectedCategories.includes(category.id)
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground/30"
              )}
            >
              <Checkbox
                checked={selectedCategories.includes(category.id)}
                onCheckedChange={() => toggleCategory(category.id)}
              />
              <span className="text-lg">{category.icon || "📦"}</span>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium block truncate">{category.name}</span>
              </div>
            </label>
          ))
        )}
      </div>

      {selectedCategories.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          {selectedCategories.length} categoria{selectedCategories.length > 1 ? 's' : ''} selecionada{selectedCategories.length > 1 ? 's' : ''}
        </p>
      )}
    </div>
  );

  const renderTemplateStep = () => (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <h3 className="font-medium text-sm">Tipo de sugestão</h3>
        <p className="text-xs text-muted-foreground">Escolha o template do modal</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {MODAL_TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => handleTemplateSelect(template.id)}
            className={cn(
              "p-4 rounded-xl border-2 transition-all text-left",
              selectedTemplate === template.id
                ? "border-primary bg-primary/5 shadow-sm"
                : "border-border hover:border-muted-foreground/30 hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center text-white text-lg",
                template.color
              )}>
                {template.icon}
              </div>
              <span className="font-medium text-sm">{template.label}</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight">
              {template.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );

  const renderComboOptionsStep = () => (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <h3 className="font-medium text-sm">Opções do Modal Casado</h3>
        <p className="text-xs text-muted-foreground">
          Selecione as categorias e escolha o que incluir de cada uma
        </p>
      </div>

      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
        {categories.map((category) => (
          <Collapsible
            key={category.id}
            open={expandedCategories.includes(category.id)}
            onOpenChange={() => toggleCategoryExpand(category.id)}
          >
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all",
                  isCategorySelected(category.id)
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground/30"
                )}
              >
                <span className="text-lg">{category.icon || "📦"}</span>
                <div className="flex-1 min-w-0 text-left">
                  <span className="text-sm font-medium block truncate">{category.name}</span>
                  {isCategorySelected(category.id) && (
                    <span className="text-[10px] text-primary">
                      {comboSelections.find(s => s.categoryId === category.id)?.options.length} opção(ões) selecionada(s)
                    </span>
                  )}
                </div>
                <ChevronDown className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform",
                  expandedCategories.includes(category.id) && "rotate-180"
                )} />
              </button>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="pl-10 pr-2 pt-2 space-y-1">
              {COMBO_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className={cn(
                    "flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all",
                    isOptionSelected(category.id, option.id)
                      ? "border-primary/50 bg-primary/5"
                      : "border-border/50 hover:bg-muted/30"
                  )}
                >
                  <Checkbox
                    checked={isOptionSelected(category.id, option.id)}
                    onCheckedChange={() => toggleComboOption(category.id, option.id)}
                  />
                  <span className="text-base">{option.icon}</span>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-medium block">{option.label}</span>
                    <span className="text-[10px] text-muted-foreground">{option.description}</span>
                  </div>
                </label>
              ))}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>

      {comboSelections.length > 0 && (
        <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
          <p className="text-xs font-medium mb-1">Resumo:</p>
          <div className="text-[11px] text-muted-foreground space-y-0.5">
            {comboSelections.map((selection) => {
              const cat = categories.find(c => c.id === selection.categoryId);
              const optionLabels = selection.options.map(
                o => COMBO_OPTIONS.find(co => co.id === o)?.label
              ).filter(Boolean);
              return (
                <p key={selection.categoryId}>
                  <span className="font-medium">{cat?.name}</span>: {optionLabels.join(", ")}
                </p>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const renderSettingsStep = () => (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <h3 className="font-medium text-sm">Personalize o modal</h3>
        <p className="text-xs text-muted-foreground">Configure o conteúdo e aparência</p>
      </div>

      {/* Preview */}
      <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
        <div className="text-center">
          <span className="text-3xl mb-2 block">{formData.icon}</span>
          <h4 className="font-semibold text-sm">{formData.title || "Título do modal"}</h4>
          <p className="text-xs text-muted-foreground mt-1">{formData.description || "Descrição"}</p>
          <div className="mt-3 space-y-2">
            <button 
              className="w-full py-2 rounded-lg text-white text-xs font-medium"
              style={{ backgroundColor: formData.button_color }}
            >
              + {formData.button_text}
            </button>
            <button className="w-full py-2 rounded-lg border border-border text-xs font-medium">
              {formData.secondary_button_text}
            </button>
          </div>
        </div>
      </div>

      {/* Name */}
      <div className="space-y-1.5">
        <Label htmlFor="name" className="text-xs">Nome do Modal (interno)</Label>
        <Input
          id="name"
          placeholder="Ex: Bebidas após Pizza"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        />
      </div>

      {/* Icon */}
      <div className="space-y-1.5">
        <Label htmlFor="icon" className="text-xs">Ícone (emoji)</Label>
        <Input
          id="icon"
          placeholder="🥤"
          value={formData.icon}
          onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
          className="text-lg"
          maxLength={4}
        />
      </div>

      {/* Title */}
      <div className="space-y-1.5">
        <Label htmlFor="title" className="text-xs">Título exibido</Label>
        <Input
          id="title"
          placeholder="Que tal uma bebida gelada? 😎"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description" className="text-xs">Descrição</Label>
        <Textarea
          id="description"
          placeholder="Complete sua experiência com uma bebida refrescante!"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={2}
        />
      </div>

      {/* Button Text */}
      <div className="space-y-1.5">
        <Label htmlFor="button_text" className="text-xs">Texto do botão principal</Label>
        <Input
          id="button_text"
          placeholder="Escolher Bebida"
          value={formData.button_text}
          onChange={(e) => setFormData({ ...formData, button_text: e.target.value })}
        />
      </div>

      {/* Secondary Button Text */}
      <div className="space-y-1.5">
        <Label htmlFor="secondary_button_text" className="text-xs">Texto do botão secundário</Label>
        <Input
          id="secondary_button_text"
          placeholder="Sem Bebida"
          value={formData.secondary_button_text}
          onChange={(e) => setFormData({ ...formData, secondary_button_text: e.target.value })}
        />
      </div>

      {/* Settings */}
      <div className="space-y-3 pt-3 border-t">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-xs">Adicionar rápido</Label>
            <p className="text-[10px] text-muted-foreground">
              Permite adicionar direto do modal
            </p>
          </div>
          <Switch
            checked={formData.show_quick_add}
            onCheckedChange={(checked) => 
              setFormData({ ...formData, show_quick_add: checked })
            }
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label className="text-xs">Ativar modal</Label>
            <p className="text-[10px] text-muted-foreground">
              Desative para pausar
            </p>
          </div>
          <Switch
            checked={formData.is_active}
            onCheckedChange={(checked) => 
              setFormData({ ...formData, is_active: checked })
            }
          />
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            {modal ? "Editar Modal" : "Novo Modal"}
          </DialogTitle>
        </DialogHeader>

        {renderStepIndicator()}

        {step === "trigger" && renderTriggerStep()}
        {step === "template" && renderTemplateStep()}
        {step === "combo_options" && renderComboOptionsStep()}
        {step === "settings" && renderSettingsStep()}

        <div className="flex gap-2 pt-4 border-t mt-4">
          {currentStepIndex > 0 && !modal && (
            <Button variant="outline" onClick={handleBack} className="gap-1">
              <ChevronLeft className="w-4 h-4" />
              Voltar
            </Button>
          )}
          
          <div className="flex-1" />
          
          {step === "trigger" && (
            <Button 
              onClick={handleNext} 
              disabled={!canProceedFromTrigger()}
              className="gap-1"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
          
          {step === "template" && (
            <Button onClick={handleNext} className="gap-1">
              Próximo
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}

          {step === "combo_options" && (
            <Button 
              onClick={handleNext} 
              disabled={!canProceedFromComboOptions()}
              className="gap-1"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
          
          {step === "settings" && (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={saving} className="gap-1">
                {saving ? "Salvando..." : modal ? "Salvar" : "Criar Modal"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
