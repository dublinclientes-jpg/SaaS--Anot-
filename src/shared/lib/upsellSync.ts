/**
 * Upsell Sync - Automatic modal creation based on category configuration
 * 
 * When a category is saved with edges, doughs, or additionals configured,
 * this module automatically creates corresponding upsell modals linked to that category.
 */

import { supabase } from "@/integrations/supabase/client";

interface UpsellSyncOptions {
  storeId: string;
  categoryId: string;
  categoryName: string;
  categoryType: "pizza" | "standard" | "beverages" | "padrao";
  hasEdges?: boolean;
  hasDoughs?: boolean;
  hasAdditionals?: boolean;
}

interface ExistingModal {
  id: string;
  modal_type: string;
  content_type: string | null;
}

/**
 * Syncs upsell modals based on category configuration.
 * Creates modals for edges, doughs, and additionals if they don't exist.
 * Does NOT delete existing modals (allows manual customization).
 */
export async function syncCategoryUpsellModals(options: UpsellSyncOptions): Promise<void> {
  const { storeId, categoryId, categoryName, categoryType, hasEdges, hasDoughs, hasAdditionals } = options;

  try {
    // Get existing modals for this category
    const { data: existingModals } = await supabase
      .from("upsell_modals")
      .select("id, modal_type, content_type")
      .eq("store_id", storeId)
      .eq("trigger_category_id", categoryId);

    const modalsToCreate: {
      store_id: string;
      trigger_category_id: string;
      name: string;
      modal_type: string;
      content_type: string;
      title: string;
      description: string;
      icon: string;
      button_text: string;
      is_active: boolean;
      show_quick_add: boolean;
      max_products: number;
      display_order: number;
    }[] = [];

    // Get current max display_order
    const { data: maxOrderData } = await supabase
      .from("upsell_modals")
      .select("display_order")
      .eq("store_id", storeId)
      .order("display_order", { ascending: false })
      .limit(1);

    let nextOrder = (maxOrderData?.[0]?.display_order || 0) + 1;

    const hasModal = (type: string, contentType?: string) => {
      return existingModals?.some((m: ExistingModal) => {
        if (contentType) {
          return m.modal_type === type || m.content_type === contentType;
        }
        return m.modal_type === type;
      });
    };

    // EDGES modal
    if (hasEdges && !hasModal("edge", "pizza_edges")) {
      modalsToCreate.push({
        store_id: storeId,
        trigger_category_id: categoryId,
        name: `Bordas - ${categoryName}`,
        modal_type: "edge",
        content_type: "pizza_edges",
        title: "Borda especial? 🧀",
        description: "Deixe sua pizza ainda mais saborosa!",
        icon: "🧀",
        button_text: "Escolher",
        is_active: true,
        show_quick_add: true,
        max_products: 6,
        display_order: nextOrder++,
      });
    }

    // DOUGHS modal
    if (hasDoughs && !hasModal("dough", "pizza_doughs")) {
      modalsToCreate.push({
        store_id: storeId,
        trigger_category_id: categoryId,
        name: `Massas - ${categoryName}`,
        modal_type: "dough",
        content_type: "pizza_doughs",
        title: "Escolha a massa 🍞",
        description: "Tradicional, integral ou especial?",
        icon: "🍞",
        button_text: "Escolher",
        is_active: true,
        show_quick_add: true,
        max_products: 6,
        display_order: nextOrder++,
      });
    }

    // ADDITIONALS modal
    if (hasAdditionals && !hasModal("additional", "additionals")) {
      modalsToCreate.push({
        store_id: storeId,
        trigger_category_id: categoryId,
        name: `Adicionais - ${categoryName}`,
        modal_type: "additional",
        content_type: "additionals",
        title: "Quer adicionar algo? ✨",
        description: "Turbine seu pedido!",
        icon: "➕",
        button_text: "Ver",
        is_active: true,
        show_quick_add: true,
        max_products: 10,
        display_order: nextOrder++,
      });
    }

    // Insert new modals
    if (modalsToCreate.length > 0) {
      const { error } = await supabase
        .from("upsell_modals")
        .insert(modalsToCreate);

      if (error) {
        console.error("Error creating upsell modals:", error);
        throw error;
      }

      console.log(`[UpsellSync] Created ${modalsToCreate.length} modals for category "${categoryName}"`);
    }
  } catch (error) {
    console.error("[UpsellSync] Error syncing modals:", error);
    // Don't throw - this is a non-critical operation
  }
}

/**
 * Checks if a category has any upsell modals configured
 */
export async function getCategoryUpsellModalsCount(storeId: string, categoryId: string): Promise<number> {
  const { count } = await supabase
    .from("upsell_modals")
    .select("id", { count: "exact", head: true })
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId);

  return count || 0;
}

/**
 * Gets all upsell modals for a category
 */
export async function getCategoryUpsellModals(storeId: string, categoryId: string) {
  const { data } = await supabase
    .from("upsell_modals")
    .select("id, name, modal_type, is_active")
    .eq("store_id", storeId)
    .eq("trigger_category_id", categoryId)
    .order("display_order");

  return data || [];
}
