/**
 * useUnifiedProductFlow - Unified hook for managing product addition flows
 * 
 * This hook replaces useStorefrontProducts and useStorefrontPizzaFlow with a
 * single, unified interface that supports all product types.
 * 
 * Features:
 * - Supports all category types: padrao, pizza, standard, beverages
 * - Manages all modal states in one place
 * - Provides ProductFlowController integration
 * - Maintains backward compatibility with existing components
 */

import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { getCategoryType, type CategoryType } from "@/shared/lib/flowTypes";
import type { Category, Product } from "./useStorefrontData";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export interface PizzaEdge {
  id: string;
  name: string;
  price: number;
}

export interface PizzaDough {
  id: string;
  name: string;
  price: number;
}

interface FlowState {
  // Which flow is currently active
  activeFlowType: "none" | "simple" | "customization" | "unified";
  
  // Product/Category being customized
  selectedProduct: Product | null;
  selectedCategory: Category | null;
  categoryType: CategoryType;
  
  // Pre-selections for customization modals
  preselectedOptionId: string | null;
  
  // Simple product drawer state
  simpleProduct: Product | null;
  simpleProductCategoryName: string;
  
  // Pizza-specific state (for backward compatibility)
  selectedPizzaSize: {
    id: string;
    name: string;
    maxFlavors: number;
    categoryId: string;
    basePrice: number;
    imageUrl: string | null;
  } | null;
  selectedPizzaEdge: PizzaEdge | null;
  showPizzaFlavorDrawer: boolean;
  showPizzaDoughDrawer: boolean;
  
  // Upsell state
  showUpsellModal: boolean;
  upsellTriggerCategoryId: string | null;
}

const INITIAL_FLOW_STATE: FlowState = {
  activeFlowType: "none",
  selectedProduct: null,
  selectedCategory: null,
  categoryType: "padrao",
  preselectedOptionId: null,
  simpleProduct: null,
  simpleProductCategoryName: "",
  selectedPizzaSize: null,
  selectedPizzaEdge: null,
  showPizzaFlavorDrawer: false,
  showPizzaDoughDrawer: false,
  showUpsellModal: false,
  upsellTriggerCategoryId: null,
};

interface UseUnifiedProductFlowOptions {
  categories: Category[];
  categoryHasOptions: Map<string, boolean>;
  isStoreOpen: boolean;
  storeId?: string;
  // If true, uses the new unified ProductFlowController for all flows
  // If false, uses the legacy modals (backward compatible)
  useUnifiedController?: boolean;
}

// Helper to check if upsell modals exist for a category
async function checkUpsellModalsExist(storeId: string, categoryId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("upsell_modals")
    .select("id")
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId)
    .eq("is_active", true)
    .limit(1);
  
  return !error && data && data.length > 0;
}

export function useUnifiedProductFlow({
  categories,
  categoryHasOptions,
  isStoreOpen,
  storeId,
  useUnifiedController = false,
}: UseUnifiedProductFlowOptions) {
  const [flowState, setFlowState] = useState<FlowState>(INITIAL_FLOW_STATE);
  const { addToCart, openCartDrawer } = useCart();

  // ============ Derived State ============
  
  const showCustomizationModal = flowState.activeFlowType === "customization";
  const showProductDetailDrawer = flowState.activeFlowType === "simple";
  const showUnifiedFlow = flowState.activeFlowType === "unified";
  // Only show flavor drawer when size is selected AND we're not in unified mode AND showPizzaFlavorDrawer flag is true
  const showPizzaFlavorDrawer = !!flowState.selectedPizzaSize && flowState.activeFlowType !== "unified" && flowState.showPizzaFlavorDrawer;

  // ============ Handlers ============

  /**
   * Handle product click - determines which flow to open based on product type
   */
  const handleProductClick = useCallback((
    product: Product & { isVirtualProduct?: boolean; primaryOptionId?: string }
  ) => {
    if (!isStoreOpen) {
      toast.error("Estabelecimento fechado", {
        description: "Não é possível adicionar itens ao carrinho no momento.",
      });
      return;
    }

    const isInventoryProduct = product.id.startsWith('inv-');
    const isStandardSizeProduct = product.id.startsWith('standard-size-');

    // Inventory products -> simple drawer
    if (isInventoryProduct) {
      const category = categories.find(c => c.id === product.category_id);
      setFlowState(prev => ({
        ...prev,
        activeFlowType: "simple",
        simpleProduct: product,
        simpleProductCategoryName: category?.name || "Estoque",
      }));
      return;
    }

    // Standard size products
    if (isStandardSizeProduct) {
      const category = categories.find(c => c.id === product.category_id);
      if (category && categoryHasOptions.has(category.id)) {
        const productForModal: Product = {
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          promotional_price: product.promotional_price,
          image_url: product.image_url || category.image_url,
          category_id: category.id,
          is_featured: false,
        };
        
        if (useUnifiedController) {
          setFlowState(prev => ({
            ...prev,
            activeFlowType: "unified",
            selectedProduct: productForModal,
            selectedCategory: category,
            categoryType: getCategoryType(category),
          }));
        } else {
          setFlowState(prev => ({
            ...prev,
            activeFlowType: "customization",
            selectedProduct: productForModal,
            selectedCategory: category,
            categoryType: getCategoryType(category),
            preselectedOptionId: null,
          }));
        }
      } else {
        setFlowState(prev => ({
          ...prev,
          activeFlowType: "simple",
          simpleProduct: product,
          simpleProductCategoryName: category?.name || "Produto",
        }));
      }
      return;
    }

    // Regular products
    const category = categories.find(c => c.id === product.category_id);
    
    if (category) {
      const productForModal: Product = product.isVirtualProduct
        ? {
            id: category.id,
            name: product.name,
            description: null,
            price: product.price,
            promotional_price: product.promotional_price,
            image_url: product.image_url || category.image_url,
            category_id: category.id,
            is_featured: false,
          }
        : product;
      
      if (categoryHasOptions.has(category.id)) {
        if (useUnifiedController) {
          setFlowState(prev => ({
            ...prev,
            activeFlowType: "unified",
            selectedProduct: productForModal,
            selectedCategory: category,
            categoryType: getCategoryType(category),
            preselectedOptionId: product.isVirtualProduct ? product.primaryOptionId || null : null,
          }));
        } else {
          setFlowState(prev => ({
            ...prev,
            activeFlowType: "customization",
            selectedProduct: productForModal,
            selectedCategory: category,
            categoryType: getCategoryType(category),
            preselectedOptionId: product.isVirtualProduct ? product.primaryOptionId || null : null,
          }));
        }
      } else {
        setFlowState(prev => ({
          ...prev,
          activeFlowType: "simple",
          simpleProduct: product,
          simpleProductCategoryName: category.name,
        }));
      }
    } else {
      setFlowState(prev => ({
        ...prev,
        activeFlowType: "simple",
        simpleProduct: product,
        simpleProductCategoryName: "Produto",
      }));
    }
  }, [categories, isStoreOpen, categoryHasOptions, useUnifiedController]);

  /**
   * Handle pizza size selection
   */
  const handlePizzaSizeSelect = useCallback((
    sizeId: string,
    sizeName: string,
    maxFlavors: number,
    basePrice: number,
    imageUrl: string | null,
    categoryId?: string
  ) => {
    if (!isStoreOpen) {
      toast.error("Estabelecimento fechado");
      return;
    }

    const category = categories.find(c => c.id === categoryId) || 
                     categories.find(c => getCategoryType(c) === "pizza");

    if (!category) return;

    if (useUnifiedController) {
      // Use unified controller - create a virtual product for the size
      setFlowState(prev => ({
        ...prev,
        activeFlowType: "unified",
        selectedProduct: {
          id: sizeId,
          name: sizeName,
          description: null,
          price: basePrice,
          promotional_price: null,
          image_url: imageUrl,
          category_id: category.id,
          is_featured: false,
        },
        selectedCategory: category,
        categoryType: "pizza",
        selectedPizzaSize: {
          id: sizeId,
          name: sizeName,
          maxFlavors,
          categoryId: category.id,
          basePrice,
          imageUrl,
        },
      }));
    } else {
      // Legacy flow - also set showPizzaFlavorDrawer to true
      setFlowState(prev => ({
        ...prev,
        selectedPizzaSize: {
          id: sizeId,
          name: sizeName,
          maxFlavors,
          categoryId: category.id,
          basePrice,
          imageUrl,
        },
        selectedCategory: category,
        showPizzaFlavorDrawer: true,
      }));
    }
  }, [categories, isStoreOpen, useUnifiedController]);

  /**
   * Handle standard item selection (açaí, poke, etc.)
   */
  const handleStandardItemSelect = useCallback((
    item: any,
    size: any,
    price: number,
    _quantity: number,
    effectiveCategory: string | null
  ) => {
    const category = categories.find(c => c.id === effectiveCategory);
    
    if (category && categoryHasOptions.has(category.id)) {
      const productForModal: Product = {
        id: `${item.id}-${size.id}`,
        name: item.name,
        description: item.description,
        price: price,
        promotional_price: null,
        image_url: item.image_url || size.image_url || category.image_url,
        category_id: category.id,
        is_featured: false,
      };
      
      if (useUnifiedController) {
        setFlowState(prev => ({
          ...prev,
          activeFlowType: "unified",
          selectedProduct: productForModal,
          selectedCategory: category,
          categoryType: "standard",
        }));
      } else {
        setFlowState(prev => ({
          ...prev,
          activeFlowType: "customization",
          selectedProduct: productForModal,
          selectedCategory: category,
          categoryType: "standard",
          preselectedOptionId: null,
        }));
      }
    } else {
      if (!isStoreOpen) {
        toast.error("Estabelecimento fechado");
        return;
      }
      
      const productForDrawer: Product = {
        id: `${item.id}-${size.id}`,
        name: item.name,
        description: item.description,
        price: price,
        promotional_price: null,
        image_url: item.image_url || size.image_url || undefined,
        category_id: effectiveCategory!,
        is_featured: false,
      };
      
      setFlowState(prev => ({
        ...prev,
        activeFlowType: "simple",
        simpleProduct: productForDrawer,
        simpleProductCategoryName: category?.name || "Produto",
      }));
    }
  }, [categories, categoryHasOptions, isStoreOpen, useUnifiedController]);

  /**
   * Show upsell modal after adding to cart
   */
  const showUpsell = useCallback((categoryId: string) => {
    setFlowState(prev => ({
      ...prev,
      showUpsellModal: true,
      upsellTriggerCategoryId: categoryId,
    }));
  }, []);

  /**
   * Pizza flavor selection complete - adds pizza to cart and shows upsell or opens cart
   */
  const handlePizzaFlavorComplete = useCallback(async (
    flavors: { id: string; name: string; price: number; surcharge: number; flavor_type: string }[],
    totalPrice: number,
    edge?: { id: string; name: string; price: number } | null,
    drink?: { id: string; name: string; price: number; promotional_price: number | null; image_url: string | null } | null,
    notes?: string
  ) => {
    const selectedSize = flowState.selectedPizzaSize;
    const category = flowState.selectedCategory;
    
    if (!selectedSize || !category) return;
    
    // Build the pizza item
    const flavorNames = flavors.map(f => f.name).join(" + ");
    const edgePrice = edge?.price || 0;
    const finalPrice = totalPrice + edgePrice;
    
    const descriptionParts = [flavorNames];
    if (edge) descriptionParts.push(`Borda: ${edge.name}`);
    if (notes) descriptionParts.push(`Obs: ${notes}`);
    
    // Add pizza to cart
    addToCart({
      id: `pizza-${selectedSize.id}-${Date.now()}`,
      name: `${category.name} ${selectedSize.name}`,
      price: finalPrice,
      quantity: 1,
      category: category.name,
      description: descriptionParts.join(" • "),
      image_url: selectedSize.imageUrl || undefined,
      flavors: flavors.map(f => ({
        name: f.name,
        isPremium: f.surcharge > 0,
        surcharge: f.surcharge,
        price: f.price,
      })),
      extras: edge ? { border: edge } : undefined,
    });

    toast.success("Pizza adicionada ao carrinho!");
    
    // Add drink if selected
    if (drink) {
      addToCart({
        id: `drink-${drink.id}-${Date.now()}`,
        product_id: drink.id,
        name: drink.name,
        price: drink.promotional_price ?? drink.price,
        quantity: 1,
        category: "Bebidas",
        image_url: drink.image_url || undefined,
      });
    }

    // Check if upsell modals exist for this category
    const categoryId = selectedSize.categoryId;
    
    // Close the flavor drawer first
    setFlowState(prev => ({
      ...prev,
      showPizzaFlavorDrawer: false,
    }));
    
    if (categoryId && storeId) {
      const hasUpsell = await checkUpsellModalsExist(storeId, categoryId);
      
      if (hasUpsell) {
        // Show upsell modal
        setFlowState(prev => ({
          ...prev,
          showUpsellModal: true,
          upsellTriggerCategoryId: categoryId,
        }));
      } else {
        // No upsell - go directly to cart
        setFlowState(INITIAL_FLOW_STATE);
        openCartDrawer();
      }
    } else {
      // No category or store - go directly to cart
      setFlowState(INITIAL_FLOW_STATE);
      openCartDrawer();
    }
  }, [flowState.selectedPizzaSize, flowState.selectedCategory, addToCart, storeId, openCartDrawer]);

  /**
   * Pizza dough selection complete
   */
  const handlePizzaDoughComplete = useCallback((
    dough: { id: string; name: string; description: string | null; price: number } | null
  ) => {
    setFlowState(prev => ({
      ...prev,
      showPizzaDoughDrawer: false,
    }));
  }, []);

  /**
   * Close handlers
   */
  const closeCustomizationModal = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      activeFlowType: "none",
      selectedProduct: null,
      selectedCategory: null,
      preselectedOptionId: null,
    }));
  }, []);

  const closeProductDetailDrawer = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      activeFlowType: "none",
      simpleProduct: null,
    }));
  }, []);

  const closeUnifiedFlow = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      activeFlowType: "none",
      selectedProduct: null,
      selectedCategory: null,
      selectedPizzaSize: null,
    }));
  }, []);

  const closePizzaFlavorDrawer = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      selectedPizzaSize: null,
    }));
  }, []);

  const closeUpsellModal = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      showUpsellModal: false,
      upsellTriggerCategoryId: null,
    }));
  }, []);

  const resetAllModals = useCallback(() => {
    setFlowState(INITIAL_FLOW_STATE);
  }, []);

  const handleUpsellClose = useCallback(() => {
    resetAllModals();
  }, [resetAllModals]);

  const handleUpsellBack = useCallback(() => {
    setFlowState(prev => ({
      ...prev,
      showUpsellModal: false,
      upsellTriggerCategoryId: null,
    }));
  }, []);

  // ============ Return ============

  return {
    // State
    ...flowState,
    showCustomizationModal,
    showProductDetailDrawer,
    showUnifiedFlow,
    showPizzaFlavorDrawer,
    
    // Handlers
    handleProductClick,
    handlePizzaSizeSelect,
    handleStandardItemSelect,
    handlePizzaFlavorComplete,
    handlePizzaDoughComplete,
    showUpsell,
    
    // Close handlers
    closeCustomizationModal,
    closeProductDetailDrawer,
    closeUnifiedFlow,
    closePizzaFlavorDrawer,
    closeUpsellModal,
    handleUpsellClose,
    handleUpsellBack,
    resetAllModals,
    
    // Setters for legacy compatibility
    setSelectedPizzaSize: (size: typeof flowState.selectedPizzaSize) => 
      setFlowState(prev => ({ ...prev, selectedPizzaSize: size })),
    setSelectedPizzaEdge: (edge: PizzaEdge | null) =>
      setFlowState(prev => ({ ...prev, selectedPizzaEdge: edge })),
    setShowPizzaFlavorDrawer: (show: boolean) =>
      setFlowState(prev => ({ ...prev, showPizzaFlavorDrawer: show })),
    setShowPizzaDoughDrawer: (show: boolean) =>
      setFlowState(prev => ({ ...prev, showPizzaDoughDrawer: show })),
    setShowUpsellModal: (show: boolean) =>
      setFlowState(prev => ({ ...prev, showUpsellModal: show })),
    setUpsellTriggerCategoryId: (id: string | null) =>
      setFlowState(prev => ({ ...prev, upsellTriggerCategoryId: id })),
  };
}
