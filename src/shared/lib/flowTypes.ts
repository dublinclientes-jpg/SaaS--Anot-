/**
 * Flow Types - Shared type definitions for the menu system
 * 
 * This file contains all the type definitions used across the menu
 * architecture, ensuring consistency between components.
 */

// ============ Category Types ============

export type CategoryType = "padrao" | "pizza" | "standard" | "beverages";

export function getCategoryType(category: { category_type?: string | null; use_sequential_flow?: boolean | null }): CategoryType {
  if (category.category_type === "pizza" || category.use_sequential_flow) {
    return "pizza";
  }
  if (category.category_type === "standard") {
    return "standard";
  }
  if (category.category_type === "beverages") {
    return "beverages";
  }
  return "padrao";
}

// ============ Flow Step Types ============

export type FlowStepType = 
  | "size" 
  | "flavor" 
  | "edge" 
  | "dough" 
  | "addon_group" 
  | "quantity" 
  | "notes"
  | "upsell";

export interface FlowStep {
  id: string;
  type: FlowStepType;
  label: string;
  isRequired: boolean;
  isEnabled: boolean;
  skipIfSingle: boolean;
  optionGroupId?: string;
  order: number;
}

// ============ Option Types ============

export type GroupPurpose = 
  | "primary_flavor"  // Main flavor selection (e.g., açaí flavors)
  | "size_modifier"   // Size variations
  | "required_choice" // Must select one
  | "addon"           // Optional extras
  | "upsell_suggestion"; // Shown as upsell

export type DisplayContext = 
  | "modal"   // Show in modal overlay
  | "inline"  // Show inline on product card
  | "step"    // Show as separate step in flow
  | "drawer"; // Show in bottom drawer

export interface OptionGroup {
  id: string;
  name: string;
  selectionType: "single" | "multiple";
  isRequired: boolean;
  minSelections: number;
  maxSelections: number | null;
  displayOrder: number;
  showItemImages: boolean;
  displayMode: DisplayContext;
  groupPurpose: GroupPurpose;
  isPrimary: boolean;
}

export interface OptionItem {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  promotionalPrice: number | null;
  promotionStartAt: string | null;
  promotionEndAt: string | null;
}

// ============ Pizza Types ============

export interface PizzaSize {
  id: string;
  name: string;
  slices: number;
  maxFlavors: number;
  basePrice: number;
  imageUrl: string | null;
}

export interface PizzaFlavor {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  flavorType: "salgada" | "doce";
  isPremium: boolean;
  price: number;
  surcharge: number;
}

export interface PizzaEdge {
  id: string;
  name: string;
  price: number;
}

export interface PizzaDough {
  id: string;
  name: string;
  description: string | null;
  price: number;
}

// ============ Standard Types (Açaí, Poke, etc.) ============

export interface StandardSize {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
}

// ============ Beverage Types ============

export interface BeverageType {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
}

export interface BeverageProduct {
  id: string;
  beverageTypeId: string;
  name: string;
  description: string | null;
  price: number;
  promotionalPrice: number | null;
  imageUrl: string | null;
}

// ============ Selection State ============

export interface FlowSelection {
  size: PizzaSize | StandardSize | null;
  flavors: PizzaFlavor[];
  edge: PizzaEdge | null;
  dough: PizzaDough | null;
  addonSelections: Record<string, { item: OptionItem; quantity: number }[]>;
  notes: string;
  quantity: number;
}

export const INITIAL_SELECTION: FlowSelection = {
  size: null,
  flavors: [],
  edge: null,
  dough: null,
  addonSelections: {},
  notes: "",
  quantity: 1,
};

// ============ Upsell Types ============

export type UpsellTriggerType = 
  | "after_category" 
  | "after_product" 
  | "cart_value" 
  | "cart_empty";

export interface UpsellRule {
  id: string;
  name: string;
  triggerType: UpsellTriggerType;
  triggerCategoryIds: string[];
  triggerProductIds: string[];
  triggerMinCartValue: number;
  suggestCategoryId: string | null;
  suggestProductIds: string[];
  modalTitle: string | null;
  modalDescription: string | null;
  priority: number;
}

// ============ Cart Item Types ============

export interface CartItemAddon {
  name: string;
  price: number;
  quantity: number;
}

export interface CartItemDetails {
  sizeName?: string;
  flavorNames?: string[];
  edgeName?: string;
  doughName?: string;
  addons: CartItemAddon[];
  notes?: string;
}

// ============ Validation Helpers ============

export function isGroupValid(
  group: OptionGroup,
  selections: { item: OptionItem; quantity: number }[]
): boolean {
  if (group.isRequired && selections.length === 0) {
    return false;
  }
  
  if (group.selectionType === "multiple") {
    if (group.minSelections > 0 && selections.length < group.minSelections) {
      return false;
    }
    if (group.maxSelections && selections.length > group.maxSelections) {
      return false;
    }
  }
  
  return true;
}

export function canAddMoreToGroup(
  group: OptionGroup,
  currentCount: number
): boolean {
  if (group.selectionType === "single") {
    return currentCount === 0;
  }
  
  if (group.maxSelections) {
    return currentCount < group.maxSelections;
  }
  
  return true;
}

// ============ Price Helpers ============

export function isPromotionActive(item: OptionItem): boolean {
  if (item.promotionalPrice === null || item.promotionalPrice >= item.price) {
    return false;
  }
  
  const now = new Date();
  
  if (item.promotionStartAt) {
    const startDate = new Date(item.promotionStartAt);
    if (now < startDate) return false;
  }
  
  if (item.promotionEndAt) {
    const endDate = new Date(item.promotionEndAt);
    if (now > endDate) return false;
  }
  
  return true;
}

export function getEffectivePrice(item: OptionItem): number {
  return isPromotionActive(item) ? item.promotionalPrice! : item.price;
}
