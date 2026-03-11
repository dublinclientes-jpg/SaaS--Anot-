// Pizza Size Grid - Base44 Exact Style
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/shared/lib/formatters";
import { OptimizedImage } from "@/components/ui/optimized-image";

interface PizzaSize {
  id: string;
  name: string;
  description: string | null;
  slices: number;
  max_flavors: number;
  base_price: number;
  image_url: string | null;
}

interface PizzaSizeGridProps {
  categoryId: string;
  storeId: string;
  displayMode?: "list" | "cards";
  fallbackImageUrl?: string | null;
  onSizeSelect: (sizeId: string, sizeName: string, maxFlavors: number, basePrice: number, imageUrl: string | null) => void;
}

async function fetchPizzaSizes(categoryId: string) {
  const { data, error } = await supabase
    .from("pizza_sizes")
    .select("*")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (error) throw error;
  return data || [];
}

export function PizzaSizeGrid({ categoryId, storeId, displayMode = "list", fallbackImageUrl, onSizeSelect }: PizzaSizeGridProps) {
  const { data: sizes, isLoading } = useQuery({
    queryKey: ["pizza-sizes", categoryId],
    queryFn: () => fetchPizzaSizes(categoryId),
    staleTime: 5 * 60 * 1000,
  });

  const isGridMode = displayMode === "cards";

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
            <Skeleton className="w-[88px] h-[88px] rounded-lg shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (!sizes || sizes.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="text-5xl mb-3">🍕</div>
        <p className="text-lg font-medium text-foreground">Nenhum tamanho cadastrado</p>
        <p className="text-muted-foreground text-sm">Os tamanhos de pizza aparecerão aqui</p>
      </div>
    );
  }

  // Cards Mode - Base44 Exact Style
  // Desktop: 3 columns, Mobile: 2 columns
  if (isGridMode) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 px-4 pb-2">
        {sizes.map((size, index) => (
          <button
            key={size.id}
            onClick={() => onSizeSelect(size.id, size.name, size.max_flavors, size.base_price, size.image_url)}
            className="flex flex-col rounded-lg overflow-hidden bg-card shadow-md transition-shadow text-left group"
          >
            {/* Image - aspect 4:3 like Base44 */}
            <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
              <OptimizedImage
                src={size.image_url}
                alt={size.name}
                aspectRatio="auto"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                fallbackIcon={<span className="text-4xl text-muted-foreground">🍕</span>}
                priority={index < 6}
              />
              {/* Badge - Top Left (Popular, Gourmet, Novidade style) */}
              {index === 1 && (
                <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[11px] font-semibold px-2 py-0.5 rounded">
                  Popular
                </div>
              )}
            </div>

            {/* Content - Below image */}
            <div className="p-3 flex flex-col gap-0.5">
              {/* Title - Medium weight, not bold */}
              <h3 className="font-medium text-foreground text-[14px] leading-tight">
                {size.name}
              </h3>
              
              {/* Description - Gray, smaller */}
              <p className="text-[12px] text-muted-foreground leading-snug">
                {size.description || (size.slices > 0 ? `${size.slices} fatias` : '')}
              </p>
              
              {/* Price - Light weight, muted color */}
              <p className="mt-1.5 text-[13px] font-normal text-muted-foreground">
                A partir de {formatCurrency(size.base_price)}
              </p>
            </div>
          </button>
        ))}
      </div>
    );
  }

  // List Mode (default) - CardapioWeb Style
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-4 pb-2">
      {sizes.map((size, index) => (
        <button
          key={size.id}
          onClick={() => onSizeSelect(size.id, size.name, size.max_flavors, size.base_price, size.image_url)}
          className="w-full flex bg-card rounded-lg border border-border/50 overflow-hidden shadow-md transition-all text-left"
        >
          {/* Text Info - Left side */}
          <div className="flex flex-col justify-between flex-1 p-3">
            <div className="space-y-1.5">
              <h3 className="text-base font-medium leading-6 text-foreground line-clamp-2">
                {size.name}
              </h3>
              
              {(size.description || size.slices > 0) && (
                <p className="text-sm font-light text-muted-foreground line-clamp-3 leading-relaxed">
                  {size.description || `${size.slices} fatias`}
                </p>
              )}
            </div>
            
            <p className="mt-3 text-base text-foreground">
              A partir de {formatCurrency(size.base_price)}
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
                fallbackIcon={<span className="text-2xl text-muted-foreground">🍕</span>}
                priority={index < 4}
              />
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
