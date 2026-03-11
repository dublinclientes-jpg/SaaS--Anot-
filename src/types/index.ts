/**
 * Shared domain types — derived from Supabase generated types.
 * 
 * These are the canonical types used across the application.
 * Instead of redefining interfaces in each file, import from here.
 * 
 * Pattern: Pick fields from Database types + add computed/casted fields.
 */
import type { Database } from "@/integrations/supabase/types";

// ============================================
// Database Row aliases (raw DB shape)
// ============================================
export type DbStore = Database["public"]["Tables"]["stores"]["Row"];
export type DbOrder = Database["public"]["Tables"]["orders"]["Row"];
export type DbCategory = Database["public"]["Tables"]["categories"]["Row"];
export type DbProduct = Database["public"]["Tables"]["products"]["Row"];
export type DbBeverageProduct = Database["public"]["Tables"]["beverage_products"]["Row"];
export type DbInventoryProduct = Database["public"]["Tables"]["inventory_products"]["Row"];
export type DbCoupon = Database["public"]["Tables"]["coupons"]["Row"];
export type DbBanner = Database["public"]["Tables"]["banners"]["Row"];
export type DbDeliveryArea = Database["public"]["Tables"]["delivery_areas"]["Row"];
export type DbPaymentMethod = Database["public"]["Tables"]["payment_methods"]["Row"];
export type DbCustomer = Database["public"]["Tables"]["customers"]["Row"];
export type DbCategoryOptionGroup = Database["public"]["Tables"]["category_option_groups"]["Row"];
export type DbCategoryOptionItem = Database["public"]["Tables"]["category_option_items"]["Row"];
export type DbLoyaltyReward = Database["public"]["Tables"]["loyalty_rewards"]["Row"];
export type DbLoyaltySettings = Database["public"]["Tables"]["loyalty_settings"]["Row"];
export type DbReview = Database["public"]["Tables"]["reviews"]["Row"];
export type DbFlowConfiguration = Database["public"]["Tables"]["flow_configurations"]["Row"];
export type DbFinancialTransaction = Database["public"]["Tables"]["financial_transactions"]["Row"];
export type DbFinancialCategory = Database["public"]["Tables"]["financial_categories"]["Row"];
export type DbInventoryMovement = Database["public"]["Tables"]["inventory_movements"]["Row"];
export type DbInventoryCategory = Database["public"]["Tables"]["inventory_categories"]["Row"];
export type DbItemPrice = Database["public"]["Tables"]["item_prices"]["Row"];

// ============================================
// Domain Types — used in components
// ============================================

/** Store data as loaded by DashboardLayout */
export interface Store {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  banner_url?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  font_family?: string | null;
  address?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  about_us?: string | null;
  google_maps_link?: string | null;
  onboarding_completed?: boolean;
  use_comanda_mode?: boolean;
  sidebar_color?: string | null;
  is_open_override?: boolean | null;
  is_active?: boolean;
  // Printer settings
  printnode_auto_print?: boolean | null;
  printnode_printer_id?: string | null;
  printnode_max_retries?: number | null;
  printer_width?: string | null;
  print_footer_message?: string | null;
  // Schedule
  schedule?: any;
  open_hour?: number | null;
  close_hour?: number | null;
  estimated_prep_time?: number | null;
  estimated_delivery_time?: number | null;
  min_order_value?: number | null;
  delivery_fee?: number | null;
}

/** Subscription info */
export interface Subscription {
  status: string;
  trial_ends_at: string | null;
  created_at: string | null;
}

/** Dashboard outlet context — passed via useOutletContext */
export interface DashboardContext {
  store: Store;
  subscription: Subscription | null;
}

/** Order item within an order's items JSONB */
export interface OrderItem {
  id?: string;
  product_id?: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  size?: string;
  flavors?: Array<{ name: string; ingredients?: string; isPremium?: boolean; surcharge?: number; price?: number }>;
  extras?: {
    border?: { id: string; name: string; price: number } | null;
    toppings?: Array<{ id: string; name: string; price: number }>;
    additionals?: Array<{ id: string; name: string; price: number; quantity: number }>;
  };
  complements?: Array<{ name: string; quantity: number; price: number }>;
}

/** Order as used in admin pages */
export interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  order_type: string;
  order_source: string | null;
  address: any;
  payment_method: string | null;
  payment_change?: number | null;
  notes: string | null;
  status: string;
  paid: boolean;
  created_at: string;
  updated_at?: string;
  table_id?: string | null;
  staff_id?: string | null;
}

/** Order status configuration */
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'completed' | 'cancelled';

/** Category for storefront/admin */
export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  image_url?: string | null;
  description?: string | null;
  category_type?: string | null;
  template?: string | null;
  display_order?: number | null;
  is_active?: boolean;
  use_sequential_flow?: boolean;
  has_base_product?: boolean | null;
  show_flavor_prices?: boolean;
  display_mode?: "cards" | "list" | "grid";
  allow_quantity_selector?: boolean;
}

/** Product (menu items from products table) */
export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promotional_price: number | null;
  promotion_start_at?: string | null;
  promotion_end_at?: string | null;
  image_url: string | null;
  category_id: string;
  is_available?: boolean;
  is_featured: boolean | null;
  display_order?: number | null;
  display_mode?: string;
  stock_quantity?: number | null;
  min_stock_alert?: number | null;
  has_stock_control?: boolean | null;
}

/** Product with computed fields used in storefront display */
export interface StorefrontProduct extends Product {
  isVirtualProduct?: boolean;
  primaryOptionId?: string;
}

/** Customer for admin pages */
export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: any;
  notes: string | null;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
  store_id: string;
}

/** Coupon */
export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  min_order_value: number | null;
  max_uses: number | null;
  max_uses_per_customer: number | null;
  uses_count: number;
  valid_from: string | null;
  valid_until: string | null;
  is_active: boolean;
  applies_to_category_id: string | null;
  applies_to_product_id: string | null;
}

/** Simple option for selects (category/product pickers) */
export interface SelectOption {
  id: string;
  name: string;
}

/** Staff session as validated by server */
export interface VerifiedStaffSession {
  id: string;
  name: string;
  role: 'admin' | 'garcom';
  store_id: string;
}
