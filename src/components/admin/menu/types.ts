/**
 * Types for Menu Management System
 * 
 * Imports canonical types from @/types and re-exports them.
 * Adds menu-specific types (pizza, standard, beverage, upsell).
 */
import type { Category, Product, Coupon } from '@/types';

// Re-export canonical types for backward compat
export type { Category, Product, Coupon };

// ============ Category Subtypes ============

export type CategoryType = "padrao" | "pizza" | "standard" | "beverages";

export type DisplayMode = "list" | "grid" | "cards";

export type TemplateType = 
  | "acaiteria" 
  | "hamburgueria" 
  | "sorveteria" 
  | "lanchonete" 
  | "restaurante" 
  | "bebidas" 
  | "personalizado";

export const DISPLAY_MODE_CONFIG: Record<DisplayMode, { label: string; icon: string; description: string }> = {
  list: { label: "Lista", icon: "☰", description: "Uma coluna, visual limpo" },
  grid: { label: "Grade 2x2", icon: "▦", description: "Duas colunas, mais produtos visíveis" },
  cards: { label: "Cards", icon: "▣", description: "Cards visuais com imagens grandes" },
};

export const CATEGORY_TYPE_CONFIG: Record<CategoryType, { label: string; icon: string; color: string }> = {
  padrao: { label: "Padrão", icon: "📦", color: "bg-slate-100 text-slate-700" },
  pizza: { label: "Pizzaria", icon: "🍕", color: "bg-orange-100 text-orange-700" },
  standard: { label: "Montável", icon: "🍔", color: "bg-amber-100 text-amber-700" },
  beverages: { label: "Bebidas", icon: "🥤", color: "bg-sky-100 text-sky-700" },
};

// Professional template configurations with unique colors
export const TEMPLATE_CONFIG: Record<string, { label: string; color: string }> = {
  pizza: { label: "Pizzaria", color: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400" },
  acaiteria: { label: "Açaíteria", color: "bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400" },
  hamburgueria: { label: "Hamburgueria", color: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400" },
  sorveteria: { label: "Sorveteria", color: "bg-pink-100 text-pink-700 dark:bg-pink-950/40 dark:text-pink-400" },
  lanchonete: { label: "Cafeteria", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-400" },
  restaurante: { label: "Restaurante", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" },
  personalizado: { label: "Personalizado", color: "bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-400" },
  bebidas: { label: "Bebidas", color: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400" },
  padrao: { label: "Padrão", color: "bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-400" },
};

// ============ Pizza Types ============

export interface PizzaSize {
  id: string;
  name: string;
  slices: number;
  max_flavors: number;
  base_price: number;
  price_model: string;
  image_url: string | null;
  is_active: boolean;
}

export interface PizzaFlavor {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  flavor_type: string;
  is_premium: boolean;
  is_active: boolean;
}

// ============ Standard Types ============

export interface StandardSize {
  id: string;
  name: string;
  base_price: number;
  description: string | null;
  is_active: boolean;
}

export interface StandardItem {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  item_type: string;
  is_premium: boolean;
  is_active: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  min_selections: number | null;
  max_selections: number | null;
  is_required: boolean | null;
  items_count?: number;
}

// ============ Beverage Types ============

export interface BeverageType {
  id: string;
  name: string;
  icon?: string | null;
  image_url?: string | null;
}

// ============ Upsell Modal Types ============

export interface UpsellModal {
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
}

export const MODAL_TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  drink: { label: "Bebidas", icon: "🥤", color: "bg-blue-100 text-blue-700 border-blue-200" },
  edge: { label: "Bordas", icon: "🍕", color: "bg-orange-100 text-orange-700 border-orange-200" },
  additional: { label: "Adicionais", icon: "➕", color: "bg-green-100 text-green-700 border-green-200" },
  accompaniment: { label: "Acompanhamentos", icon: "🍟", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  custom: { label: "Personalizado", icon: "✨", color: "bg-purple-100 text-purple-700 border-purple-200" },
  combo: { label: "Combo", icon: "🎯", color: "bg-pink-100 text-pink-700 border-pink-200" },
  dough: { label: "Massas", icon: "🥖", color: "bg-amber-100 text-amber-700 border-amber-200" },
};

// ============ Stats Types ============

export interface MenuStats {
  totalCategories: number;
  activeCategories: number;
  totalProducts: number;
  activeProducts: number;
  lowStockCount: number;
  activeCoupons: number;
  activeBanners: number;
  activeUpsells: number;
}
