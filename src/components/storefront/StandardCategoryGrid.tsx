// Standard Category Product Grid - Anota AI Exact Style
import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/shared/lib/formatters";
import { Crown } from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { Skeleton } from "@/components/ui/skeleton";
import { FavoriteButton } from "./FavoriteButton";
import { useFavorites } from "@/hooks/useFavorites";

interface StandardItem {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  item_type: string;
  is_premium: boolean;
}

interface StandardSize {
  id: string;
  name: string;
  base_price: number;
  description: string | null;
  image_url: string | null;
}

interface StandardItemPrice {
  item_id: string;
  size_id: string;
  price: number;
  is_available: boolean;
}

interface CategorySettings {
  display_mode?: "cards" | "list";
  allow_quantity_selector?: boolean;
}

interface StandardCategoryGridProps {
  categoryId: string;
  storeId: string;
  onItemSelect: (item: StandardItem, size: StandardSize, price: number, quantity?: number) => void;
  showFavorites?: boolean;
  displayMode?: "cards" | "list";
  allowQuantitySelector?: boolean;
  fallbackImageUrl?: string | null;
}

export function StandardCategoryGrid({
  categoryId,
  storeId,
  onItemSelect,
  showFavorites = true,
  displayMode: propDisplayMode,
  allowQuantitySelector: propAllowQuantity,
  fallbackImageUrl,
}: StandardCategoryGridProps) {
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const { isFavorite, toggleFavorite } = useFavorites(storeId);

  // Fetch category settings
  const { data: categorySettings } = useQuery({
    queryKey: ["category-settings", categoryId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("display_mode, allow_quantity_selector")
        .eq("id", categoryId)
        .single();
      
      if (error) throw error;
      return data as CategorySettings;
    },
    enabled: !!categoryId,
  });

  const allowQuantitySelector = propAllowQuantity !== undefined ? propAllowQuantity : (categorySettings?.allow_quantity_selector !== false);

  // Fetch sizes for this category
  const { data: sizes, isLoading: sizesLoading } = useQuery({
    queryKey: ["standard-sizes", categoryId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("standard_sizes")
        .select("id, name, base_price, description, image_url")
        .eq("category_id", categoryId)
        .eq("is_active", true)
        .order("display_order");
      
      if (error) throw error;
      return data as StandardSize[];
    },
    enabled: !!categoryId,
  });

  // Fetch items for this category
  const { data: items, isLoading: itemsLoading } = useQuery({
    queryKey: ["standard-items", categoryId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("standard_items")
        .select("id, name, description, image_url, item_type, is_premium")
        .eq("category_id", categoryId)
        .eq("is_active", true)
        .order("display_order");
      
      if (error) throw error;
      return data as StandardItem[];
    },
    enabled: !!categoryId,
  });

  // Fetch prices
  const { data: prices } = useQuery({
    queryKey: ["standard-item-prices", categoryId],
    queryFn: async () => {
      if (!items || items.length === 0) return [];
      
      const itemIds = items.map(i => i.id);
      const { data, error } = await supabase
        .from("item_prices")
        .select("item_id, size_id, price, is_available")
        .in("item_id", itemIds)
        .eq("item_type", "standard_item")
        .eq("is_available", true);
      
      if (error) throw error;
      return data as unknown as StandardItemPrice[];
    },
    enabled: !!items && items.length > 0,
  });

  // Build price map
  const priceMap = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    (prices || []).forEach(p => {
      if (!map.has(p.item_id)) {
        map.set(p.item_id, new Map());
      }
      map.get(p.item_id)!.set(p.size_id, p.price);
    });
    return map;
  }, [prices]);

  // Auto-select first size
  const effectiveSize = selectedSizeId || sizes?.[0]?.id || null;

  const getQuantity = (itemId: string) => quantities[itemId] || 1;

  const handleItemClick = useCallback((item: StandardItem) => {
    const size = sizes?.find(s => s.id === effectiveSize);
    if (!size) return;

    const itemPrice = priceMap.get(item.id)?.get(size.id);
    const price = itemPrice !== undefined ? itemPrice : size.base_price;
    const quantity = allowQuantitySelector ? getQuantity(item.id) : 1;
    
    onItemSelect(item, size, price, quantity);
    // Reset quantity after adding
    if (allowQuantitySelector) {
      setQuantities(prev => ({ ...prev, [item.id]: 1 }));
    }
  }, [sizes, effectiveSize, priceMap, onItemSelect, allowQuantitySelector, quantities]);

  const isLoading = sizesLoading || itemsLoading;

  // Determine display mode early for skeleton
  const effectiveDisplayMode = propDisplayMode ?? categorySettings?.display_mode ?? "list";
  const isGridMode = effectiveDisplayMode === "cards";

  if (isLoading) {
    return isGridMode ? (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 px-4 pb-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex flex-col rounded-lg overflow-hidden bg-card">
            <Skeleton className="aspect-[4/3] w-full" />
            <div className="p-3 space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-5 w-24" />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <div className="px-4 pb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-start justify-between py-5 border-b border-border">
            <div className="flex-1 space-y-2 pr-4">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="w-20 h-20 rounded-lg shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  // If no items, show sizes as the selectable products
  if (!items || items.length === 0) {
    if (sizes && sizes.length > 0) {
      // Cards Mode - Base44 Exact Style (same as PizzaSizeGrid)
      if (isGridMode) {
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 px-4 pb-2">
            {sizes.map((size, index) => {
              const quantity = getQuantity(size.id);
              
              return (
                <button
                  key={size.id}
                  onClick={() => onItemSelect({ 
                    id: size.id, 
                    name: size.name, 
                    description: size.description,
                    image_url: size.image_url,
                    item_type: 'standard',
                    is_premium: false 
                  }, size, size.base_price, allowQuantitySelector ? quantity : 1)}
                  className="flex flex-col rounded-lg overflow-hidden bg-card shadow-md transition-shadow text-left group"
                >
                  {/* Image - aspect 4:3 like Base44 */}
                  <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
                    <OptimizedImage
                      src={size.image_url}
                      alt={size.name}
                      aspectRatio="auto"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      fallbackIcon={<span className="text-4xl text-muted-foreground">🍽️</span>}
                    />
                  </div>

                  {/* Content - Below image */}
                  <div className="p-3 flex flex-col gap-0.5">
                    {/* Title - Medium weight, not bold */}
                    <h3 className="font-medium text-foreground text-[14px] leading-tight">
                      {size.name}
                    </h3>
                    
                    {/* Description - Gray, smaller */}
                    {size.description && (
                      <p className="text-[12px] text-muted-foreground leading-snug line-clamp-2">
                        {size.description}
                      </p>
                    )}
                    
                    {/* Price - Light weight, muted color */}
                    <p className="mt-1.5 text-[13px] font-normal text-muted-foreground">
                      {formatCurrency(size.base_price)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        );
      }

      // List Mode (default) - CardapioWeb Style
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-4 pb-2">
          {sizes.map((size, index) => {
            const quantity = getQuantity(size.id);
            
            return (
              <button
                key={size.id}
                onClick={() => onItemSelect({ 
                  id: size.id, 
                  name: size.name, 
                  description: size.description,
                  image_url: size.image_url,
                  item_type: 'standard',
                  is_premium: false 
                }, size, size.base_price, allowQuantitySelector ? quantity : 1)}
                className="w-full flex bg-card rounded-lg border border-border/50 overflow-hidden shadow-md transition-all text-left"
              >
                {/* Text Info - Left side */}
                <div className="flex flex-col justify-between flex-1 p-3">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-medium leading-6 text-foreground line-clamp-2">
                      {size.name}
                    </h3>
                    
                    {size.description && (
                      <p className="text-sm font-light text-muted-foreground line-clamp-3 leading-relaxed">
                        {size.description}
                      </p>
                    )}
                  </div>
                  
                  <p className="mt-3 text-base text-foreground">
                    {formatCurrency(size.base_price)}
                  </p>
                </div>

                {/* Image - Right side */}
                <div className="p-1 ml-auto">
                  <div className="relative w-28 h-28 lg:w-32 lg:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    <OptimizedImage
                      src={size.image_url || fallbackImageUrl}
                      alt={size.name}
                      aspectRatio="auto"
                      className="w-full h-full object-cover"
                      fallbackIcon={<span className="text-2xl text-muted-foreground">🍽️</span>}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      );
    }
    
    return (
      <div className="p-8 text-center">
        <div className="text-5xl mb-3">🍽️</div>
        <p className="text-lg font-medium text-foreground">Nenhum item cadastrado</p>
        <p className="text-muted-foreground text-sm">Os itens aparecerão aqui</p>
      </div>
    );
  }

  return (
    <div className="px-4 pb-2 space-y-3 bg-background">
      {/* Size selector */}
      {sizes && sizes.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {sizes.map(size => (
            <button
              key={size.id}
              onClick={() => setSelectedSizeId(size.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                effectiveSize === size.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {size.name}
              <span className="ml-1 text-xs opacity-75">
                {formatCurrency(size.base_price)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Items - Cards Mode - Base44 Exact Style (same as PizzaSizeGrid) */}
      {isGridMode ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {items.map((item, index) => {
            const selectedSize = sizes?.find(s => s.id === effectiveSize);
            const itemPrice = priceMap.get(item.id)?.get(effectiveSize || '');
            const displayPrice = itemPrice !== undefined ? itemPrice : selectedSize?.base_price || 0;

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item)}
                className="flex flex-col rounded-lg overflow-hidden bg-card shadow-md transition-shadow text-left group"
              >
                {/* Image - aspect 4:3 like Base44 */}
                <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
                  <OptimizedImage
                    src={item.image_url}
                    alt={item.name}
                    aspectRatio="auto"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    fallbackIcon={<span className="text-4xl text-muted-foreground">🍽️</span>}
                  />
                  {/* Premium Badge - Top Left */}
                  {item.is_premium && (
                    <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[11px] font-semibold px-2 py-0.5 rounded flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      Premium
                    </div>
                  )}
                  {/* Favorite Button - Top Right */}
                  {showFavorites && (
                    <div onClick={(e) => { e.stopPropagation(); toggleFavorite(item.id); }} className="absolute top-2 right-2">
                      <FavoriteButton
                        isFavorite={isFavorite(item.id)}
                        onToggle={() => {}}
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                {/* Content - Below image */}
                <div className="p-3 flex flex-col gap-0.5">
                  {/* Title - Medium weight, not bold */}
                  <h3 className="font-medium text-foreground text-[14px] leading-tight">
                    {item.name}
                  </h3>
                  
                  {/* Description - Gray, smaller */}
                  {item.description && (
                    <p className="text-[12px] text-muted-foreground leading-snug line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  
                  {/* Price - Light weight, muted color */}
                  <p className="mt-1.5 text-[13px] font-normal text-muted-foreground">
                    {formatCurrency(displayPrice)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* Items list - List Mode (default) - CardapioWeb Style */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((item, index) => {
            const selectedSize = sizes?.find(s => s.id === effectiveSize);
            const itemPrice = priceMap.get(item.id)?.get(effectiveSize || '');
            const displayPrice = itemPrice !== undefined ? itemPrice : selectedSize?.base_price || 0;

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item)}
                className="w-full flex bg-card rounded-lg border border-border/50 overflow-hidden shadow-md transition-all text-left"
              >
                {/* Text Info - Left side */}
                <div className="flex flex-col justify-between flex-1 p-3">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-medium leading-6 text-foreground line-clamp-2">
                      {item.name}
                      {item.is_premium && (
                        <Crown className="w-3.5 h-3.5 inline-block ml-1.5 text-primary" />
                      )}
                    </h3>
                    
                    {item.description && (
                      <p className="text-sm font-light text-muted-foreground line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                  
                  <p className="mt-3 text-base text-foreground">
                    {formatCurrency(displayPrice)}
                  </p>
                </div>

                {/* Image - Right side */}
                <div className="p-1 ml-auto">
                  <div className="relative w-28 h-28 lg:w-32 lg:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    <OptimizedImage
                      src={item.image_url || fallbackImageUrl}
                      alt={item.name}
                      aspectRatio="auto"
                      className="w-full h-full object-cover"
                      fallbackIcon={<span className="text-2xl text-muted-foreground">🍽️</span>}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}