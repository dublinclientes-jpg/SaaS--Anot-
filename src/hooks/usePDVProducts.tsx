import { useCallback, useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * PDV Products Hook - Uses the SAME data structure as the digital menu
 * 
 * This mirrors useStorefrontData logic to ensure PDV shows exactly
 * the same products that appear in the digital menu.
 */

export interface PDVTable {
  id: string;
  number: string;
  name: string | null;
  status: string;
  updated_at: string | null;
}

export interface PDVCategory {
  id: string;
  name: string;
  icon: string | null;
  template: string | null;
  categoryType: string | null;
  useSequentialFlow: boolean;
}

export interface PDVPaymentMethod {
  id: string;
  name: string;
  icon_type: string;
  requires_change?: boolean;
}

export interface PDVProduct {
  id: string;
  name: string;
  description?: string | null;
  image_url?: string | null;
  price: number;
  promotional_price?: number | null;
  category_id: string;
  category_name?: string;
  hasComplements?: boolean;
  isInventory?: boolean;
  sourceType: "primary_item" | "standard_size" | "inventory" | "beverage" | "pizza_size";
  sourceId: string;
}

// Option group for PDV
export interface PDVOptionGroup {
  id: string;
  name: string;
  categoryId: string;
  isPrimary: boolean;
  isRequired: boolean;
  selectionType: "single" | "multiple";
  minSelections: number;
  maxSelections: number | null;
  showItemImages: boolean;
  displayOrder: number;
  items: PDVOptionItem[];
}

export interface PDVOptionItem {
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

export interface PizzaSize {
  id: string;
  name: string;
  slices: number;
  maxFlavors: number;
  basePrice: number;
  imageUrl: string | null;
  categoryId: string;
}

export interface PizzaFlavor {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  flavorType: string;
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

export interface StandardSize {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
}

export interface BeverageType {
  id: string;
  categoryId: string;
  name: string;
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

export function usePDVProducts(storeId: string | undefined) {
  const [products, setProducts] = useState<PDVProduct[]>([]);
  const [categories, setCategories] = useState<PDVCategory[]>([]);
  
  // ALL option groups by category (includes both primary and secondary)
  const [optionGroupsByCategory, setOptionGroupsByCategory] = useState<Map<string, PDVOptionGroup[]>>(new Map());
  
  const [tables, setTables] = useState<PDVTable[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PDVPaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  // Pizza data
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);

  // Standard data
  const [standardSizes, setStandardSizes] = useState<StandardSize[]>([]);

  // Beverage data
  const [beverageTypes, setBeverageTypes] = useState<BeverageType[]>([]);
  const [beverageProducts, setBeverageProducts] = useState<BeverageProduct[]>([]);

  const loadData = useCallback(async () => {
    if (!storeId) return;

    try {
      setLoading(true);

      // Parallel load all core data - mirroring useStorefrontData
      const [
        categoriesRes,
        optionGroupsRes,
        standardSizesRes,
        pizzaSizesRes,
        beverageTypesRes,
        beverageProductsRes,
        invCategoriesRes,
        invProductsRes,
        tablesRes,
        paymentsRes,
      ] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, icon, template, category_type, use_sequential_flow")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("category_option_groups")
          .select("id, category_id, name, is_primary, is_required, selection_type, min_selections, max_selections, show_item_images, display_order")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("standard_sizes")
          .select("id, category_id, name, description, base_price, image_url")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("pizza_sizes")
          .select("id, category_id, name, slices, max_flavors, base_price, image_url")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("beverage_types")
          .select("id, category_id, name, icon, image_url")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("beverage_products")
          .select("id, beverage_type_id, name, description, price, promotional_price, image_url")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("inventory_categories")
          .select("id, name, icon")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("inventory_products")
          .select("id, name, description, price, promotional_price, image_url, category_id, stock_quantity")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .gt("stock_quantity", 0)
          .order("display_order"),
        supabase
          .from("tables")
          .select("id, number, name, status, updated_at")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
        supabase
          .from("payment_methods")
          .select("id, name, icon_type, requires_change")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order"),
      ]);

      const cats = categoriesRes.data || [];
      const invCats = invCategoriesRes.data || [];
      const groups = optionGroupsRes.data || [];
      const stdSizes = standardSizesRes.data || [];
      const pzSizes = pizzaSizesRes.data || [];
      const bevTypes = beverageTypesRes.data || [];
      const bevProducts = beverageProductsRes.data || [];

      // Load ALL option items for ALL groups
      let optionItemsMap = new Map<string, PDVOptionItem[]>();
      if (groups.length > 0) {
        const groupIds = groups.map((g) => g.id);
        const { data: optionItems } = await supabase
          .from("category_option_items")
          .select("id, group_id, name, description, additional_price, promotional_price, promotion_start_at, promotion_end_at, image_url")
          .in("group_id", groupIds)
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("display_order");

        (optionItems || []).forEach((item) => {
          const existing = optionItemsMap.get(item.group_id) || [];
          existing.push({
            id: item.id,
            groupId: item.group_id,
            name: item.name,
            description: item.description,
            imageUrl: item.image_url,
            price: item.additional_price || 0,
            promotionalPrice: item.promotional_price,
            promotionStartAt: item.promotion_start_at,
            promotionEndAt: item.promotion_end_at,
          });
          optionItemsMap.set(item.group_id, existing);
        });
      }

      // Build ALL option groups by category (including primary and secondary)
      const groupsByCategoryMap = new Map<string, PDVOptionGroup[]>();
      groups.forEach((g) => {
        const items = optionItemsMap.get(g.id) || [];
        
        const pdvGroup: PDVOptionGroup = {
          id: g.id,
          name: g.name,
          categoryId: g.category_id,
          isPrimary: g.is_primary,
          isRequired: g.is_required,
          selectionType: g.selection_type as "single" | "multiple",
          minSelections: g.min_selections,
          maxSelections: g.max_selections,
          showItemImages: g.show_item_images,
          displayOrder: g.display_order,
          items,
        };

        const existing = groupsByCategoryMap.get(g.category_id) || [];
        existing.push(pdvGroup);
        groupsByCategoryMap.set(g.category_id, existing);
      });

      // Sort groups by display_order within each category
      groupsByCategoryMap.forEach((categoryGroups, categoryId) => {
        categoryGroups.sort((a, b) => a.displayOrder - b.displayOrder);
        groupsByCategoryMap.set(categoryId, categoryGroups);
      });

      setOptionGroupsByCategory(groupsByCategoryMap);

      // Separate primary groups for product display
      const primaryGroups = groups.filter((g) => g.is_primary);
      const categoryPrimaryGroupMap = new Map<string, typeof primaryGroups[0]>();
      primaryGroups.forEach((g) => {
        categoryPrimaryGroupMap.set(g.category_id, g);
      });

      // Track which categories have what type of data
      const categoriesWithStandardSizes = new Set<string>(stdSizes.map((s) => s.category_id));
      const categoriesWithPizzaSizes = new Set<string>(pzSizes.map((s) => s.category_id));
      const categoriesWithBeverages = new Set<string>(bevTypes.map((t) => t.category_id));

      // Store pizza sizes
      setPizzaSizes(pzSizes.map((s) => ({
        id: s.id,
        name: s.name,
        slices: s.slices || 8,
        maxFlavors: s.max_flavors || 1,
        basePrice: s.base_price || 0,
        imageUrl: s.image_url,
        categoryId: s.category_id,
      })));

      // Store standard sizes
      setStandardSizes(stdSizes.map((s) => ({
        id: s.id,
        categoryId: s.category_id,
        name: s.name,
        description: s.description,
        basePrice: s.base_price || 0,
        imageUrl: s.image_url,
      })));

      // Store beverage types
      setBeverageTypes(bevTypes.map((t) => ({
        id: t.id,
        categoryId: t.category_id,
        name: t.name,
        icon: t.icon,
        imageUrl: t.image_url,
      })));

      // Store beverage products
      setBeverageProducts(bevProducts.map((p) => ({
        id: p.id,
        beverageTypeId: p.beverage_type_id,
        name: p.name,
        description: p.description,
        price: p.price || 0,
        promotionalPrice: p.promotional_price,
        imageUrl: p.image_url,
      })));

      // Build products list for display
      const allProducts: PDVProduct[] = [];

      // For each category, determine what products to show
      cats.forEach((cat) => {
        const categoryType = cat.category_type;
        const categoryGroups = groupsByCategoryMap.get(cat.id) || [];
        const hasSecondaryGroups = categoryGroups.some(g => !g.isPrimary && g.items.length > 0);
        
        // PIZZA categories - show sizes first
        if (categoryType === "pizza" || categoriesWithPizzaSizes.has(cat.id)) {
          const sizes = pzSizes.filter((s) => s.category_id === cat.id);
          sizes.forEach((size) => {
            allProducts.push({
              id: `pizza-size-${size.id}`,
              name: size.name,
              description: `${size.slices || 8} fatias • até ${size.max_flavors || 1} sabor(es)`,
              image_url: size.image_url,
              price: size.base_price || 0,
              promotional_price: null,
              category_id: cat.id,
              category_name: cat.name,
              hasComplements: true,
              sourceType: "pizza_size",
              sourceId: size.id,
            });
          });
          return;
        }

        // BEVERAGES categories - show beverage types
        if (categoryType === "beverages" || categoriesWithBeverages.has(cat.id)) {
          const types = bevTypes.filter((t) => t.category_id === cat.id);
          types.forEach((type) => {
            const typeProducts = bevProducts.filter((p) => p.beverage_type_id === type.id);
            const prices = typeProducts.map((p) => p.promotional_price ?? p.price);
            const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
            
            allProducts.push({
              id: `beverage-type-${type.id}`,
              name: type.name,
              description: `${typeProducts.length} opções disponíveis`,
              image_url: type.image_url,
              price: minPrice,
              promotional_price: null,
              category_id: cat.id,
              category_name: cat.name,
              hasComplements: true,
              sourceType: "beverage",
              sourceId: type.id,
            });
          });
          return;
        }

        // STANDARD categories (açaí, poke) - show sizes
        if (categoryType === "standard" || categoriesWithStandardSizes.has(cat.id)) {
          const sizes = stdSizes.filter((s) => s.category_id === cat.id);
          sizes.forEach((size) => {
            allProducts.push({
              id: `standard-size-${size.id}`,
              name: size.name,
              description: size.description,
              image_url: size.image_url,
              price: size.base_price || 0,
              promotional_price: null,
              category_id: cat.id,
              category_name: cat.name,
              hasComplements: hasSecondaryGroups,
              sourceType: "standard_size",
              sourceId: size.id,
            });
          });
          return;
        }

        // PADRAO categories - show primary group items
        const primaryGroup = categoryPrimaryGroupMap.get(cat.id);
        if (primaryGroup) {
          const items = optionItemsMap.get(primaryGroup.id) || [];
          items.forEach((item) => {
            let promoPrice: number | null = null;
            
            if (item.promotionalPrice !== null) {
              const now = new Date();
              const start = item.promotionStartAt ? new Date(item.promotionStartAt) : null;
              const end = item.promotionEndAt ? new Date(item.promotionEndAt) : null;
              if ((!start || now >= start) && (!end || now <= end)) {
                promoPrice = item.promotionalPrice;
              }
            }

            allProducts.push({
              id: `item-${item.id}`,
              name: item.name,
              description: item.description,
              image_url: item.imageUrl,
              price: item.price,
              promotional_price: promoPrice,
              category_id: cat.id,
              category_name: cat.name,
              hasComplements: hasSecondaryGroups,
              sourceType: "primary_item",
              sourceId: item.id,
            });
          });
        }
      });

      // Inventory products
      (invProductsRes.data || []).forEach((p) => {
        const category = invCats.find((c) => c.id === p.category_id);
        allProducts.push({
          id: `inv-${p.id}`,
          name: p.name,
          description: p.description,
          image_url: p.image_url,
          price: p.price,
          promotional_price: p.promotional_price,
          category_id: `inv-${p.category_id}`,
          category_name: category?.name,
          isInventory: true,
          sourceType: "inventory",
          sourceId: p.id,
        });
      });

      setProducts(allProducts);

      // Build categories list
      const allCategories: PDVCategory[] = [
        ...cats.map((c) => ({
          id: c.id,
          name: c.name,
          icon: c.icon,
          template: c.template,
          categoryType: c.category_type,
          useSequentialFlow: c.use_sequential_flow || false,
        })),
        ...invCats.map((c) => ({
          id: `inv-${c.id}`,
          name: `📦 ${c.name}`,
          icon: c.icon,
          template: null,
          categoryType: null,
          useSequentialFlow: false,
        })),
      ];
      setCategories(allCategories);

      setTables(tablesRes.data || []);
      setPaymentMethods(paymentsRes.data || []);
    } catch (error) {
      console.error("Error loading PDV data:", error);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter products by category
  const getProductsByCategory = useCallback(
    (categoryId: string) => {
      if (categoryId === "all") return products;
      return products.filter((p) => p.category_id === categoryId);
    },
    [products]
  );

  // Get ALL option groups for a category (including primary and secondary)
  const getCategoryOptionGroups = useCallback(
    (categoryId: string, excludePrimary = false): PDVOptionGroup[] => {
      const groups = optionGroupsByCategory.get(categoryId) || [];
      if (excludePrimary) {
        return groups.filter(g => !g.isPrimary);
      }
      return groups;
    },
    [optionGroupsByCategory]
  );

  // Get pizza flavors for a size
  const getPizzaFlavors = useCallback(
    async (sizeId: string, categoryId: string): Promise<PizzaFlavor[]> => {
      if (!storeId) return [];
      
      const { data: flavors } = await supabase
        .from("pizza_flavors")
        .select("id, name, description, image_url, flavor_type, is_premium")
        .eq("store_id", storeId)
        .eq("category_id", categoryId)
        .eq("is_active", true)
        .order("display_order");

      if (!flavors?.length) return [];

      const flavorIds = flavors.map((f) => f.id);
      const { data: prices } = await supabase
        .from("item_prices")
        .select("item_id, price, surcharge")
        .in("item_id", flavorIds)
        .eq("size_id", sizeId)
        .eq("item_type", "flavor")
        .eq("is_available", true);

      const priceMap = new Map((prices || []).map((p) => [p.item_id, { price: p.price || 0, surcharge: p.surcharge || 0 }]));

      // Return ALL flavors, using basePrice=0 for those without specific pricing
      return flavors.map((f) => {
        const priceData = priceMap.get(f.id);
        return {
          id: f.id,
          name: f.name,
          description: f.description,
          imageUrl: f.image_url,
          flavorType: f.flavor_type || "salgada",
          isPremium: f.is_premium || false,
          price: priceData?.price || 0,
          surcharge: priceData?.surcharge || 0,
        };
      });
    },
    [storeId]
  );

  // Get pizza edges for a size
  const getPizzaEdges = useCallback(
    async (sizeId: string, categoryId: string): Promise<PizzaEdge[]> => {
      if (!storeId) return [];

      const { data: edges } = await supabase
        .from("pizza_edges")
        .select("id, name")
        .eq("store_id", storeId)
        .eq("category_id", categoryId)
        .eq("is_active", true)
        .order("display_order");

      if (!edges?.length) return [];

      const edgeIds = edges.map((e) => e.id);
      const { data: prices } = await supabase
        .from("item_prices")
        .select("item_id, price")
        .in("item_id", edgeIds)
        .eq("size_id", sizeId)
        .eq("item_type", "edge")
        .eq("is_available", true);

      const priceMap = new Map((prices || []).map((p) => [p.item_id, p.price || 0]));

      return edges
        .filter((e) => priceMap.has(e.id))
        .map((e) => ({
          id: e.id,
          name: e.name,
          price: priceMap.get(e.id) || 0,
        }));
    },
    [storeId]
  );

  // Get pizza doughs for a size
  const getPizzaDoughs = useCallback(
    async (sizeId: string, categoryId: string): Promise<PizzaDough[]> => {
      if (!storeId) return [];

      const { data: doughs } = await supabase
        .from("pizza_doughs")
        .select("id, name, description")
        .eq("store_id", storeId)
        .eq("category_id", categoryId)
        .eq("is_active", true)
        .order("display_order");

      if (!doughs?.length) return [];

      const doughIds = doughs.map((d) => d.id);
      const { data: prices } = await supabase
        .from("item_prices")
        .select("item_id, price")
        .in("item_id", doughIds)
        .eq("size_id", sizeId)
        .eq("item_type", "dough")
        .eq("is_available", true);

      const priceMap = new Map((prices || []).map((p) => [p.item_id, p.price || 0]));

      return doughs
        .filter((d) => priceMap.has(d.id))
        .map((d) => ({
          id: d.id,
          name: d.name,
          description: d.description,
          price: priceMap.get(d.id) || 0,
        }));
    },
    [storeId]
  );

  // Get beverage products for a type
  const getBeverageProductsByType = useCallback(
    (typeId: string): BeverageProduct[] => {
      return beverageProducts.filter((p) => p.beverageTypeId === typeId);
    },
    [beverageProducts]
  );

  return {
    products,
    categories,
    tables,
    setTables,
    paymentMethods,
    loading,
    getProductsByCategory,
    getCategoryOptionGroups,
    getPizzaFlavors,
    getPizzaEdges,
    getPizzaDoughs,
    getBeverageProductsByType,
    pizzaSizes,
    standardSizes,
    beverageTypes,
    beverageProducts,
    reload: loadData,
  };
}

// Helper to format occupation time
export const formatOccupationTime = (updatedAt: string | null): string => {
  if (!updatedAt) return "";
  const start = new Date(updatedAt);
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "agora";
  if (diffMins < 60) return `${diffMins}min`;

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return mins > 0 ? `${hours}h${mins}min` : `${hours}h`;
};

// Helper to check if promotion is active
export function isPromotionActive(item: PDVOptionItem): boolean {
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

// Helper to get effective price
export function getEffectivePrice(item: PDVOptionItem): number {
  return isPromotionActive(item) ? item.promotionalPrice! : item.price;
}
