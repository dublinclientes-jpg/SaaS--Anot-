/**
 * Category Templates - Business model templates for the Universal Category Editor
 * Includes Pizza, Standard (Montáveis), and Beverages
 */
import { IceCream, Sandwich, UtensilsCrossed, Coffee, Sparkles, GlassWater, Pizza } from "lucide-react";

export interface BusinessTemplate {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  color: string;
  exampleCategories: string[];
  categoryType: "pizza" | "standard" | "beverages";
  hasSizes: boolean;
  sizes?: { name: string; price: number; slices?: number; maxFlavors?: number; priceModel?: string }[];
  optionGroups: {
    name: string;
    description: string;
    isRequired: boolean;
    minSelections: number;
    maxSelections: number;
    selectionType: "single" | "multiple";
    freeItems: boolean;
    items: { name: string; price: number }[];
    /** For pizza edges/doughs that have per-size pricing */
    hasSizePricing?: boolean;
  }[];
}

export const BUSINESS_TEMPLATES: BusinessTemplate[] = [
  // ===== PIZZARIA =====
  {
    id: "pizzaria",
    name: "Pizzaria",
    icon: <Pizza className="w-6 h-6" />,
    description: "Tamanhos, sabores, bordas e massas personalizáveis",
    color: "bg-orange-500/10 border-orange-500/30 text-orange-600",
    exampleCategories: ["Pizzas Salgadas", "Pizzas Doces", "Calzones", "Esfihas"],
    categoryType: "pizza",
    hasSizes: true,
    sizes: [
      { name: "Broto (4 fatias)", price: 25, slices: 4, maxFlavors: 1, priceModel: "highest" },
      { name: "Média (6 fatias)", price: 35, slices: 6, maxFlavors: 2, priceModel: "highest" },
      { name: "Grande (8 fatias)", price: 45, slices: 8, maxFlavors: 3, priceModel: "highest" },
      { name: "Família (12 fatias)", price: 60, slices: 12, maxFlavors: 4, priceModel: "highest" },
    ],
    optionGroups: [
      {
        name: "Bordas",
        description: "Escolha sua borda recheada",
        isRequired: false,
        minSelections: 0,
        maxSelections: 1,
        selectionType: "single",
        freeItems: false,
        hasSizePricing: true,
        items: [
          { name: "Catupiry", price: 8 },
          { name: "Cheddar", price: 8 },
          { name: "Chocolate", price: 10 },
        ],
      },
      {
        name: "Massas",
        description: "Escolha o tipo de massa",
        isRequired: false,
        minSelections: 0,
        maxSelections: 1,
        selectionType: "single",
        freeItems: true,
        hasSizePricing: true,
        items: [
          { name: "Tradicional", price: 0 },
          { name: "Integral", price: 0 },
          { name: "Pan", price: 3 },
        ],
      },
      {
        name: "Adicionais",
        description: "Turbine sua pizza",
        isRequired: false,
        minSelections: 0,
        maxSelections: 10,
        selectionType: "multiple",
        freeItems: false,
        hasSizePricing: false,
        items: [
          { name: "Bacon extra", price: 5 },
          { name: "Queijo extra", price: 4 },
          { name: "Calabresa extra", price: 5 },
        ],
      },
    ],
  },
  // ===== AÇAÍTERIA =====
  {
    id: "acaiteria",
    name: "Açaíteria",
    icon: <IceCream className="w-6 h-6" />,
    description: "Açaí, cremes e sobremesas geladas com montagem personalizada",
    color: "bg-purple-500/10 border-purple-500/30 text-purple-600",
    exampleCategories: ["Açaí na Tigela", "Açaí no Copo", "Cremes", "Vitaminas"],
    categoryType: "standard",
    hasSizes: true,
    sizes: [
      { name: "300ml (P)", price: 15 },
      { name: "500ml (M)", price: 22 },
      { name: "700ml (G)", price: 28 },
      { name: "1 Litro", price: 35 },
    ],
    optionGroups: [
      { name: "Creme base", description: "Escolha o creme base", isRequired: false, minSelections: 0, maxSelections: 2, selectionType: "multiple", freeItems: true, items: [{ name: "Açaí puro", price: 0 }, { name: "Açaí com banana", price: 0 }, { name: "Cupuaçu", price: 0 }] },
      { name: "Frutas", description: "Escolha suas frutas", isRequired: false, minSelections: 0, maxSelections: 4, selectionType: "multiple", freeItems: true, items: [{ name: "Banana", price: 0 }, { name: "Morango", price: 0 }, { name: "Kiwi", price: 0 }, { name: "Manga", price: 0 }] },
      { name: "Acompanhamentos", description: "Até 8 acompanhamentos", isRequired: false, minSelections: 0, maxSelections: 8, selectionType: "multiple", freeItems: true, items: [{ name: "Granola", price: 0 }, { name: "Leite em pó", price: 0 }, { name: "Paçoca", price: 0 }, { name: "Leite condensado", price: 0 }] },
      { name: "Adicionais pagos", description: "Turbine seu açaí", isRequired: false, minSelections: 0, maxSelections: 10, selectionType: "multiple", freeItems: false, items: [{ name: "Nutella", price: 5 }, { name: "Bis", price: 3 }, { name: "Ovomaltine", price: 4 }, { name: "Leite Ninho", price: 3 }] },
    ],
  },
  // ===== HAMBURGUERIA =====
  {
    id: "hamburgueria",
    name: "Hamburgueria",
    icon: <Sandwich className="w-6 h-6" />,
    description: "Hambúrgueres artesanais com personalização completa",
    color: "bg-orange-500/10 border-orange-500/30 text-orange-600",
    exampleCategories: ["Hambúrgueres clássicos", "Especiais", "Combos"],
    categoryType: "standard",
    hasSizes: false,
    optionGroups: [
      { name: "Ponto da Carne", description: "Como você quer a carne?", isRequired: true, minSelections: 1, maxSelections: 1, selectionType: "single", freeItems: true, items: [{ name: "Mal passado", price: 0 }, { name: "Ao ponto", price: 0 }, { name: "Bem passado", price: 0 }] },
      { name: "Tipo de pão", description: "Escolha o pão", isRequired: false, minSelections: 0, maxSelections: 1, selectionType: "single", freeItems: true, items: [{ name: "Brioche", price: 0 }, { name: "Australiano", price: 0 }, { name: "Tradicional", price: 0 }] },
      { name: "Adicionais", description: "Turbine seu hambúrguer", isRequired: false, minSelections: 0, maxSelections: 10, selectionType: "multiple", freeItems: false, items: [{ name: "Bacon extra", price: 5 }, { name: "Ovo", price: 3 }, { name: "Cheddar extra", price: 4 }] },
      { name: "Remover ingredientes", description: "Não quer algum?", isRequired: false, minSelections: 0, maxSelections: 10, selectionType: "multiple", freeItems: true, items: [{ name: "Sem cebola", price: 0 }, { name: "Sem tomate", price: 0 }, { name: "Sem alface", price: 0 }] },
    ],
  },
  // ===== SORVETERIA =====
  {
    id: "sorveteria",
    name: "Sorveteria",
    icon: <IceCream className="w-6 h-6" />,
    description: "Sorvetes, picolés e sundaes",
    color: "bg-pink-500/10 border-pink-500/30 text-pink-600",
    exampleCategories: ["Casquinha", "Copão", "Sundae", "Picolés"],
    categoryType: "standard",
    hasSizes: true,
    sizes: [{ name: "1 bola", price: 8 }, { name: "2 bolas", price: 14 }, { name: "3 bolas", price: 18 }],
    optionGroups: [
      { name: "Sabores", description: "Escolha os sabores", isRequired: true, minSelections: 1, maxSelections: 3, selectionType: "multiple", freeItems: true, items: [{ name: "Chocolate", price: 0 }, { name: "Morango", price: 0 }, { name: "Baunilha", price: 0 }, { name: "Creme", price: 0 }] },
      { name: "Coberturas", description: "Coberturas especiais", isRequired: false, minSelections: 0, maxSelections: 3, selectionType: "multiple", freeItems: false, items: [{ name: "Calda de chocolate", price: 3 }, { name: "Chantilly", price: 2 }, { name: "Granulado", price: 1 }] },
    ],
  },
  // ===== LANCHONETE =====
  {
    id: "lanchonete",
    name: "Lanchonete / Cafeteria",
    icon: <Coffee className="w-6 h-6" />,
    description: "Salgados, cafés e lanches rápidos",
    color: "bg-amber-500/10 border-amber-500/30 text-amber-600",
    exampleCategories: ["Salgados", "Cafés", "Sucos", "Sanduíches"],
    categoryType: "standard",
    hasSizes: true,
    sizes: [{ name: "Pequeno", price: 8 }, { name: "Médio", price: 12 }, { name: "Grande", price: 16 }],
    optionGroups: [
      { name: "Tipo de leite", description: "Qual leite?", isRequired: false, minSelections: 0, maxSelections: 1, selectionType: "single", freeItems: true, items: [{ name: "Integral", price: 0 }, { name: "Desnatado", price: 0 }, { name: "Sem lactose", price: 1 }] },
      { name: "Adicionais", description: "Complemente seu pedido", isRequired: false, minSelections: 0, maxSelections: 5, selectionType: "multiple", freeItems: false, items: [{ name: "Chantilly", price: 2 }, { name: "Canela", price: 1 }] },
    ],
  },
  // ===== RESTAURANTE =====
  {
    id: "restaurante",
    name: "Restaurante",
    icon: <UtensilsCrossed className="w-6 h-6" />,
    description: "Pratos executivos, marmitas e refeições",
    color: "bg-emerald-500/10 border-emerald-500/30 text-emerald-600",
    exampleCategories: ["Pratos Executivos", "Marmitas", "Porções"],
    categoryType: "standard",
    hasSizes: true,
    sizes: [{ name: "Individual", price: 25 }, { name: "Casal", price: 45 }, { name: "Família", price: 80 }],
    optionGroups: [
      { name: "Escolha do arroz", description: "Qual arroz?", isRequired: false, minSelections: 0, maxSelections: 1, selectionType: "single", freeItems: true, items: [{ name: "Arroz branco", price: 0 }, { name: "Arroz integral", price: 0 }, { name: "Sem arroz", price: 0 }] },
      { name: "Acompanhamentos", description: "Escolha acompanhamentos", isRequired: false, minSelections: 0, maxSelections: 3, selectionType: "multiple", freeItems: true, items: [{ name: "Feijão", price: 0 }, { name: "Farofa", price: 0 }, { name: "Salada", price: 0 }] },
    ],
  },
  // ===== BEBIDAS =====
  {
    id: "bebidas",
    name: "Bebidas",
    icon: <GlassWater className="w-6 h-6" />,
    description: "Refrigerantes, sucos, cervejas e drinks",
    color: "bg-cyan-500/10 border-cyan-500/30 text-cyan-600",
    exampleCategories: ["Refrigerantes", "Sucos", "Cervejas", "Água"],
    categoryType: "beverages",
    hasSizes: true,
    sizes: [{ name: "Lata 350ml", price: 6 }, { name: "600ml", price: 8 }, { name: "1 Litro", price: 10 }],
    optionGroups: [
      { name: "Temperatura", description: "Como prefere?", isRequired: false, minSelections: 0, maxSelections: 1, selectionType: "single", freeItems: true, items: [{ name: "Gelada", price: 0 }, { name: "Natural", price: 0 }] },
    ],
  },
  // ===== PERSONALIZADO (always last) =====
  {
    id: "personalizado",
    name: "Personalizado",
    icon: <Sparkles className="w-6 h-6" />,
    description: "Configure do zero, do seu jeito",
    color: "bg-primary/10 border-primary/30 text-primary",
    exampleCategories: ["Qualquer tipo de produto"],
    categoryType: "standard",
    hasSizes: false,
    optionGroups: [],
  },
];

/** Get template by ID */
export function getTemplateById(id: string): BusinessTemplate | undefined {
  return BUSINESS_TEMPLATES.find(t => t.id === id);
}

/** Check if a template is pizza-type */
export function isPizzaTemplate(templateId: string | null): boolean {
  if (!templateId) return false;
  const tmpl = getTemplateById(templateId);
  return tmpl?.categoryType === "pizza";
}

/** Check if a template is beverages-type */
export function isBeveragesTemplate(templateId: string | null): boolean {
  return templateId === "bebidas";
}
