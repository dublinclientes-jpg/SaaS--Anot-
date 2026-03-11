/**
 * MenuManagerPage - Professional SaaS-level Menu Management
 * Refactored for clarity, performance, and maintainability
 */

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

// Menu components
import {
  Category,
  Product,
  PizzaSize,
  PizzaFlavor,
  StandardSize,
  OptionGroup,
  BeverageType,
  CategoryType,
} from "@/components/admin/menu/types";
import { CategoryCard } from "@/components/admin/menu/CategoryCard";
import { MenuHeader } from "@/components/admin/menu/MenuHeader";
import { EmptyState } from "@/components/admin/menu/EmptyState";
import { CategoryModelSelector } from "@/components/admin/menu/CategoryModelSelector";


// Legacy components (to be migrated)
import { MenuItemWizard, ItemFormData } from "@/components/admin/MenuItemWizard";
import { StandardItemWizard } from "@/components/admin/StandardItemWizard";

export default function MenuManagerPage() {
  const navigate = useNavigate();
  const { profile, loading: authLoading } = useAuth();
  
  // Core state
  const [loading, setLoading] = useState(true);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // UI state
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [showModelSelector, setShowModelSelector] = useState(false);
  
  // Expansion state
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [loadingProducts, setLoadingProducts] = useState<Set<string>>(new Set());
  
  // Category data
  const [categoryProducts, setCategoryProducts] = useState<Record<string, Product[]>>({});
  const [categoryPizzaSizes, setCategoryPizzaSizes] = useState<Record<string, PizzaSize[]>>({});
  const [categoryPizzaFlavors, setCategoryPizzaFlavors] = useState<Record<string, PizzaFlavor[]>>({});
  const [categoryStandardSizes, setCategoryStandardSizes] = useState<Record<string, StandardSize[]>>({});
  const [categoryOptionGroups, setCategoryOptionGroups] = useState<Record<string, OptionGroup[]>>({});
  const [categoryBeverageTypes, setCategoryBeverageTypes] = useState<Record<string, BeverageType[]>>({});
  
  // Item counts for display (without needing to expand)
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});
  
  // Modal state
  const [showItemWizard, setShowItemWizard] = useState(false);
  const [preselectedCategoryId, setPreselectedCategoryId] = useState<string | null>(null);
  const [showStandardItemWizard, setShowStandardItemWizard] = useState(false);
  const [standardItemCategoryId, setStandardItemCategoryId] = useState<string | null>(null);


  // Drag sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load initial data
  useEffect(() => {
    if (!authLoading && profile?.store_id) loadData();
  }, [authLoading, profile?.store_id]);

  // Auto-refresh item counts every 10 seconds
  useEffect(() => {
    if (!storeId || categories.length === 0) return;
    
    loadAllItemCounts();
    const interval = setInterval(loadAllItemCounts, 10000);
    return () => clearInterval(interval);
  }, [storeId, categories]);

  // Load item counts for all categories (lightweight query)
  const loadAllItemCounts = async () => {
    if (!storeId) return;
    
    const counts: Record<string, number> = {};
    
    try {
      // Parallel queries for all category types
      const [productsRes, flavorsRes, sizesRes, beveragesRes, optionGroupsRes] = await Promise.all([
        supabase.from("products").select("category_id").eq("store_id", storeId),
        supabase.from("pizza_flavors").select("category_id").eq("store_id", storeId),
        supabase.from("standard_sizes").select("category_id").eq("store_id", storeId).eq("is_active", true),
        supabase.from("beverage_types").select("category_id").eq("store_id", storeId).eq("is_active", true),
        supabase.from("category_option_groups").select("category_id").eq("store_id", storeId).eq("is_active", true),
      ]);

      // Count products per category (padrao type)
      productsRes.data?.forEach((p: { category_id: string }) => {
        counts[p.category_id] = (counts[p.category_id] || 0) + 1;
      });
      
      // Count pizza flavors per category
      flavorsRes.data?.forEach((f: { category_id: string }) => {
        counts[f.category_id] = (counts[f.category_id] || 0) + 1;
      });
      
      // Count standard sizes per category (standard type uses sizes)
      sizesRes.data?.forEach((s: { category_id: string }) => {
        counts[s.category_id] = (counts[s.category_id] || 0) + 1;
      });
      
      // Count beverage types per category
      beveragesRes.data?.forEach((b: { category_id: string }) => {
        counts[b.category_id] = (counts[b.category_id] || 0) + 1;
      });
      
      // Count option groups per category (for standard categories without sizes)
      // Only count if no sizes exist for this category
      optionGroupsRes.data?.forEach((g: { category_id: string }) => {
        if (!counts[g.category_id]) {
          counts[g.category_id] = (counts[g.category_id] || 0) + 1;
        }
      });

      setItemCounts(counts);
    } catch (error) {
      console.error("Error loading item counts:", error);
    }
  };

  const loadData = async () => {
    try {
      if (!profile?.store_id) return;
      setStoreId(profile.store_id);

      const { data: cats } = await supabase
        .from("categories")
        .select("*")
        .eq("store_id", profile.store_id)
        .order("display_order");

      setCategories((cats as Category[]) || []);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  // Load category products/items
  const loadCategoryData = useCallback(async (categoryId: string, categoryType?: string | null) => {
    if (loadingProducts.has(categoryId)) return;
    
    setLoadingProducts(prev => new Set(prev).add(categoryId));
    
    try {
      if (categoryType === "pizza") {
        const [sizesResult, flavorsResult] = await Promise.all([
          supabase
            .from("pizza_sizes")
            .select("id, name, slices, max_flavors, base_price, price_model, image_url, is_active")
            .eq("category_id", categoryId)
            .order("display_order"),
          supabase
            .from("pizza_flavors")
            .select("id, name, description, image_url, flavor_type, is_premium, is_active")
            .eq("category_id", categoryId)
            .order("display_order")
        ]);
        
        setCategoryPizzaSizes(prev => ({ ...prev, [categoryId]: sizesResult.data || [] }));
        setCategoryPizzaFlavors(prev => ({ ...prev, [categoryId]: flavorsResult.data || [] }));
        
      } else if (categoryType === "standard" || categoryType === "beverages") {
        const [sizesResult, groupsResult, beverageTypesResult] = await Promise.all([
          supabase.from("standard_sizes").select("*").eq("category_id", categoryId).eq("is_active", true).order("display_order"),
          supabase.from("category_option_groups").select("*").eq("category_id", categoryId).eq("is_active", true).order("display_order"),
          supabase.from("beverage_types").select("id, name, icon, image_url").eq("category_id", categoryId).eq("is_active", true).order("display_order")
        ]);
        
        setCategoryStandardSizes(prev => ({ ...prev, [categoryId]: sizesResult.data || [] }));
        setCategoryOptionGroups(prev => ({ ...prev, [categoryId]: groupsResult.data || [] }));
        setCategoryBeverageTypes(prev => ({ ...prev, [categoryId]: beverageTypesResult.data || [] }));
        
      } else {
        const { data: products } = await supabase
          .from("products")
          .select("*")
          .eq("category_id", categoryId)
          .order("display_order");
        
        setCategoryProducts(prev => ({ ...prev, [categoryId]: products || [] }));
      }
    } catch (error) {
      console.error("Error loading category data:", error);
    } finally {
      setLoadingProducts(prev => {
        const newSet = new Set(prev);
        newSet.delete(categoryId);
        return newSet;
      });
    }
  }, [loadingProducts]);

  // Toggle category expansion
  const toggleCategory = useCallback((categoryId: string, categoryType?: string | null) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
        // Load data when expanding
        const needsLoad = categoryType === "pizza" 
          ? !categoryPizzaSizes[categoryId]
          : categoryType === "standard" || categoryType === "beverages"
          ? !categoryStandardSizes[categoryId]
          : !categoryProducts[categoryId];
        
        if (needsLoad) {
          loadCategoryData(categoryId, categoryType);
        }
      }
      return newSet;
    });
  }, [categoryPizzaSizes, categoryStandardSizes, categoryProducts, loadCategoryData]);

  // Handle drag end
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = categories.findIndex(c => c.id === active.id);
    const newIndex = categories.findIndex(c => c.id === over.id);
    const newCategories = arrayMove(categories, oldIndex, newIndex);
    
    setCategories(newCategories);

    try {
      for (let i = 0; i < newCategories.length; i++) {
        await supabase
          .from("categories")
          .update({ display_order: i })
          .eq("id", newCategories[i].id);
      }
      toast.success("Ordem atualizada!");
    } catch (error) {
      console.error("Error updating order:", error);
      toast.error("Erro ao atualizar ordem");
      loadData();
    }
  };

  // Toggle category active
  const handleToggleActive = async (categoryId: string, isActive: boolean) => {
    try {
      await supabase.from("categories").update({ is_active: isActive }).eq("id", categoryId);
      setCategories(prev => prev.map(c => c.id === categoryId ? { ...c, is_active: isActive } : c));
      toast.success(isActive ? "Categoria ativada" : "Categoria desativada");
    } catch (error) {
      toast.error("Erro ao atualizar categoria");
    }
  };

  // Delete category
  const handleDeleteCategory = async (category: Category) => {
    if (!confirm(`Excluir categoria "${category.name}"? Todos os itens serão removidos.`)) return;

    try {
      await supabase.from("categories").delete().eq("id", category.id);
      setCategories(prev => prev.filter(c => c.id !== category.id));
      toast.success("Categoria excluída!");
    } catch (error) {
      toast.error("Erro ao excluir categoria");
    }
  };

  // Duplicate category
  const handleDuplicateCategory = async (category: Category) => {
    try {
      const maxOrder = Math.max(0, ...categories.map(c => c.display_order || 0));
      await supabase.from("categories").insert({
        store_id: storeId,
        name: `${category.name} (Cópia)`,
        slug: `${category.slug}-copia-${Date.now()}`,
        description: category.description,
        icon: category.icon,
        image_url: category.image_url,
        category_type: category.category_type,
        display_mode: category.display_mode,
        display_order: maxOrder + 1,
        is_active: true,
      });
      toast.success("Categoria duplicada!");
      loadData();
    } catch (error) {
      toast.error("Erro ao duplicar categoria");
    }
  };

  // Delete flavor
  const handleDeleteFlavor = async (flavorId: string) => {
    if (!confirm("Excluir este sabor?")) return;
    try {
      await supabase.from("item_prices").delete().eq("item_id", flavorId).eq("item_type", "flavor");
      await supabase.from("pizza_flavors").delete().eq("id", flavorId);
      setCategoryPizzaFlavors(prev => {
        const updated = { ...prev };
        for (const catId in updated) {
          updated[catId] = updated[catId].filter(f => f.id !== flavorId);
        }
        return updated;
      });
      toast.success("Sabor excluído!");
    } catch (error) {
      toast.error("Erro ao excluir sabor");
    }
  };

  // Delete standard size
  const handleDeleteSize = async (sizeId: string) => {
    if (!confirm("Excluir este tamanho?")) return;
    try {
      await supabase.from("standard_sizes").delete().eq("id", sizeId);
      setCategoryStandardSizes(prev => {
        const updated = { ...prev };
        for (const catId in updated) {
          updated[catId] = updated[catId].filter(s => s.id !== sizeId);
        }
        return updated;
      });
      toast.success("Tamanho excluído!");
    } catch (error) {
      toast.error("Erro ao excluir tamanho");
    }
  };

  // Delete option group
  const handleDeleteOptionGroup = async (groupId: string) => {
    if (!confirm("Excluir este grupo de opções?")) return;
    try {
      await supabase.from("category_option_items").delete().eq("group_id", groupId);
      await supabase.from("category_option_groups").delete().eq("id", groupId);
      setCategoryOptionGroups(prev => {
        const updated = { ...prev };
        for (const catId in updated) {
          updated[catId] = updated[catId].filter(g => g.id !== groupId);
        }
        return updated;
      });
      toast.success("Grupo excluído!");
    } catch (error) {
      toast.error("Erro ao excluir grupo");
    }
  };

  // Delete beverage type
  const handleDeleteBeverageType = async (typeId: string) => {
    if (!confirm("Excluir este tipo de bebida?")) return;
    try {
      await supabase.from("beverage_products").delete().eq("beverage_type_id", typeId);
      await supabase.from("beverage_types").delete().eq("id", typeId);
      setCategoryBeverageTypes(prev => {
        const updated = { ...prev };
        for (const catId in updated) {
          updated[catId] = updated[catId].filter(t => t.id !== typeId);
        }
        return updated;
      });
      toast.success("Tipo de bebida excluído!");
    } catch (error) {
      toast.error("Erro ao excluir tipo de bebida");
    }
  };

  // Delete product
  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Excluir este produto?")) return;
    try {
      await supabase.from("products").delete().eq("id", productId);
      setCategoryProducts(prev => {
        const updated = { ...prev };
        for (const catId in updated) {
          updated[catId] = updated[catId].filter(p => p.id !== productId);
        }
        return updated;
      });
      toast.success("Produto excluído!");
    } catch (error) {
      toast.error("Erro ao excluir produto");
    }
  };

  // Add item to category
  const handleAddItem = (category: Category) => {
    if (category.category_type === "pizza") {
      navigate(`/dashboard/pizza-flavor/new?categoryId=${category.id}`);
    } else if (category.category_type === "standard") {
      setStandardItemCategoryId(category.id);
      setShowStandardItemWizard(true);
    } else if (category.category_type === "beverages") {
      navigate(`/dashboard/beverage/new?categoryId=${category.id}`);
    } else {
      setPreselectedCategoryId(category.id);
      setShowItemWizard(true);
    }
  };

  // Save item
  const handleSaveItem = async (itemData: ItemFormData, action: 'save' | 'save-and-new') => {
    try {
      if (!storeId) return;

      const price = parseFloat(itemData.price.replace(',', '.')) || 0;
      const { data: newProduct, error } = await supabase.from("products").insert({
        store_id: storeId,
        category_id: itemData.categoryId,
        name: itemData.name,
        description: itemData.description,
        price: price,
        image_url: itemData.imageUrl,
        is_available: itemData.availability !== 'paused',
        has_stock_control: itemData.hasStockControl,
        stock_quantity: itemData.hasStockControl ? itemData.stockQuantity : 0,
        min_stock_alert: itemData.hasStockControl ? itemData.minStockAlert : 5,
        unit: itemData.unit,
        display_mode: itemData.displayMode || 'direct',
      }).select().single();

      if (error) throw error;
      
      toast.success("Item criado!");
      
      if (newProduct) {
        setCategoryProducts(prev => ({
          ...prev,
          [itemData.categoryId]: [...(prev[itemData.categoryId] || []), newProduct as Product]
        }));
        setExpandedCategories(prev => new Set(prev).add(itemData.categoryId));
      }
      
      if (action === 'save') {
        setShowItemWizard(false);
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar item");
    }
  };

  // Filter categories
  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === "all" ||
      (filterType === "active" && category.is_active) ||
      (filterType === "inactive" && !category.is_active) ||
      filterType === category.category_type;
    return matchesSearch && matchesFilter;
  });

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-10 w-full" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const editorContent = (
      <>
        {/* Header */}
        <MenuHeader
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          filterType={filterType}
          onFilterChange={setFilterType}
          onNewCategory={() => setShowModelSelector(true)}
        />

        {/* Categories List */}
        {filteredCategories.length === 0 ? (
          <EmptyState
            title="Nenhuma categoria encontrada"
            description={categories.length === 0 
              ? "Crie sua primeira categoria para começar a montar seu cardápio"
              : "Tente ajustar os filtros de busca"
            }
            actionLabel={categories.length === 0 ? "Criar Categoria" : undefined}
            onAction={categories.length === 0 ? () => setShowModelSelector(true) : undefined}
          />
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filteredCategories.map(c => c.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {filteredCategories.map(category => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    isExpanded={expandedCategories.has(category.id)}
                    isLoading={loadingProducts.has(category.id)}
                    products={categoryProducts[category.id]}
                    pizzaSizes={categoryPizzaSizes[category.id]}
                    pizzaFlavors={categoryPizzaFlavors[category.id]}
                    standardSizes={categoryStandardSizes[category.id]}
                    optionGroups={categoryOptionGroups[category.id]}
                    beverageTypes={categoryBeverageTypes[category.id]}
                    itemCount={itemCounts[category.id] || 0}
                    onToggleExpand={() => toggleCategory(category.id, category.category_type)}
                    onToggleActive={(isActive) => handleToggleActive(category.id, isActive)}
                    onEdit={() => navigate(`/dashboard/category/edit?edit=${category.id}`)}
                    onDuplicate={() => handleDuplicateCategory(category)}
                    onDelete={() => handleDeleteCategory(category)}
                    onAddItem={() => handleAddItem(category)}
                    onDeleteFlavor={handleDeleteFlavor}
                    onDeleteSize={handleDeleteSize}
                    onDeleteOptionGroup={handleDeleteOptionGroup}
                    onDeleteBeverageType={handleDeleteBeverageType}
                    onDeleteProduct={handleDeleteProduct}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Footer count */}
        {filteredCategories.length > 0 && (
          <p className="text-center text-muted-foreground text-sm">
            {filteredCategories.length} de {categories.length} categorias
          </p>
        )}

        {/* Model Selector Modal */}
        <CategoryModelSelector
          open={showModelSelector}
          onOpenChange={setShowModelSelector}
        />

        {/* Item Wizard */}
        <MenuItemWizard
          open={showItemWizard}
          onOpenChange={setShowItemWizard}
          categories={categories.map(c => ({ id: c.id, name: c.name }))}
          preselectedCategoryId={preselectedCategoryId || undefined}
          onSave={handleSaveItem}
        />

        {/* Standard Item Wizard */}
        {storeId && standardItemCategoryId && (
          <StandardItemWizard
            open={showStandardItemWizard}
            onOpenChange={setShowStandardItemWizard}
            categoryId={standardItemCategoryId}
            storeId={storeId}
            onSave={() => loadCategoryData(standardItemCategoryId, "standard")}
          />
        )}
      </>
    );

    return (
      <div className="space-y-4">
        {editorContent}
      </div>
    );
}
