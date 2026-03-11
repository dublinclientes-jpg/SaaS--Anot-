// Beverage Types Grid - Displays beverage types for a category
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BeverageProductsDrawer } from "./BeverageProductsDrawer";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

interface BeverageType {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  is_active: boolean;
  display_order: number | null;
}

interface BeverageTypesGridProps {
  categoryId: string;
  storeId: string;
  isStoreOpen: boolean;
}

async function fetchBeverageTypes(categoryId: string) {
  const { data, error } = await supabase
    .from("beverage_types")
    .select("id, name, description, icon, image_url, is_active, display_order")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (error) throw error;
  return data as BeverageType[];
}

export function BeverageTypesGrid({ categoryId, storeId, isStoreOpen }: BeverageTypesGridProps) {
  const [selectedType, setSelectedType] = useState<BeverageType | null>(null);
  const { addToCart } = useCart();

  const { data: beverageTypes, isLoading } = useQuery({
    queryKey: ["beverage-types", categoryId],
    queryFn: () => fetchBeverageTypes(categoryId),
    enabled: !!categoryId,
    staleTime: 2 * 60 * 1000,
  });

  const handleTypeClick = (type: BeverageType) => {
    setSelectedType(type);
  };

  const handleAddToCart = async (product: any) => {
    if (!isStoreOpen) {
      toast.error("Estabelecimento fechado", {
        description: "Não é possível adicionar itens ao carrinho no momento.",
      });
      return;
    }

    const effectivePrice = product.promotional_price !== null && product.promotional_price < product.price
      ? product.promotional_price
      : product.price;

    await addToCart({
      id: product.id,
      name: product.name,
      price: effectivePrice,
      quantity: 1,
      category: "Bebidas",
      image_url: product.image_url,
    });

    toast.success("Adicionado ao carrinho!", {
      description: product.name,
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 px-5 pb-32">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  if (!beverageTypes || beverageTypes.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground px-4">
        <div className="text-4xl mb-2">🍹</div>
        <p className="font-medium">Nenhum tipo de bebida cadastrado</p>
        <p className="text-sm mt-1">Configure os tipos na área administrativa</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-4 pb-2">
        {beverageTypes.map((type, index) => (
          <div
            key={type.id}
            className="flex w-full cursor-pointer bg-card rounded-lg border border-border/50 shadow-md transition-all duration-200 overflow-hidden"
            onClick={() => handleTypeClick(type)}
          >
            {/* Content - Left Side */}
            <div className="flex flex-col justify-between flex-1 p-3">
              <div className="space-y-1.5">
                <h3 className="text-base font-medium leading-6 text-foreground line-clamp-2">
                  {type.name}
                </h3>
                {type.description && (
                  <p className="text-sm font-light text-muted-foreground line-clamp-3 leading-relaxed">
                    {type.description}
                  </p>
                )}
              </div>
              <div className="mt-3">
                <span className="text-xs text-muted-foreground font-medium">
                  Toque para ver opções →
                </span>
              </div>
            </div>

            {/* Image - Right Side */}
            <div className="p-1 ml-auto">
              <div className="relative w-28 h-28 lg:w-32 lg:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                {type.image_url ? (
                  <img
                    src={type.image_url}
                    alt={type.name}
                    className="w-full h-full object-cover"
                    loading={index < 6 ? "eager" : "lazy"}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-2xl">
                    {type.icon || "🍹"}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Products Drawer */}
      {selectedType && (
        <BeverageProductsDrawer
          open={!!selectedType}
          onClose={() => setSelectedType(null)}
          beverageTypeId={selectedType.id}
          beverageTypeName={selectedType.name}
          storeId={storeId}
          categoryId={categoryId}
          onAddToCart={handleAddToCart}
        />
      )}
    </>
  );
}
