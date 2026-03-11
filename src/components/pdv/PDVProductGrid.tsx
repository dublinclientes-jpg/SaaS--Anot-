import { useState } from "react";
import { Search, Plus, Package, Pizza, Coffee, IceCream } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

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

interface PDVProductGridProps {
  products: PDVProduct[];
  onProductClick: (product: PDVProduct) => void;
  searchRef?: React.RefObject<HTMLInputElement>;
}

export function PDVProductGrid({
  products,
  onProductClick,
  searchRef,
}: PDVProductGridProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getDisplayPrice = (product: PDVProduct) => {
    return {
      price: product.promotional_price ?? product.price,
      originalPrice: product.promotional_price ? product.price : null,
    };
  };

  const getProductIcon = (product: PDVProduct) => {
    if (product.sourceType === "beverage") return <Coffee className="w-6 h-6 text-muted-foreground/50" />;
    if (product.id.startsWith("pizza-size-")) return <Pizza className="w-6 h-6 text-muted-foreground/50" />;
    if (product.id.startsWith("standard-size-")) return <IceCream className="w-6 h-6 text-muted-foreground/50" />;
    return <Package className="w-6 h-6 text-muted-foreground/50" />;
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-card border rounded-lg">
      {/* Search header */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            ref={searchRef}
            placeholder="Buscar produto... (F3)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/50 border-0 focus-visible:ring-1"
          />
        </div>
      </div>

      {/* Products grid */}
      <ScrollArea className="flex-1 p-3">
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground">
            <Package className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-sm">Nenhum produto encontrado</p>
            {searchQuery && (
              <p className="text-xs mt-1">Tente buscar por outro termo</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2">
            {filteredProducts.map((product) => {
              const priceInfo = getDisplayPrice(product);
              
              return (
                <button
                  key={product.id}
                  onClick={() => onProductClick(product)}
                  className={cn(
                    "group relative flex flex-col p-3 rounded-lg border bg-background",
                    "hover:border-primary hover:shadow-md transition-all text-left",
                    "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                  )}
                >
                  {/* Badges */}
                  <div className="absolute top-2 right-2 flex flex-col gap-1">
                    {product.hasComplements && (
                      <Badge className="text-[9px] px-1.5 py-0.5">
                        <Plus className="w-2 h-2 mr-0.5" />
                        Opções
                      </Badge>
                    )}
                    {product.isInventory && (
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0.5">
                        Estoque
                      </Badge>
                    )}
                  </div>

                  {/* Image */}
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-16 object-cover rounded-md mb-2"
                    />
                  ) : (
                    <div className="w-full h-16 bg-muted rounded-md mb-2 flex items-center justify-center">
                      {getProductIcon(product)}
                    </div>
                  )}

                  {/* Info */}
                  <p className="font-medium text-sm line-clamp-2 mb-1 pr-8">
                    {product.name}
                  </p>
                  
                  <div className="mt-auto">
                    {product.description && (
                      <p className="text-[10px] text-muted-foreground truncate mb-1">
                        {product.description}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-primary">
                        {formatCurrency(priceInfo.price)}
                      </span>
                      {priceInfo.originalPrice && (
                        <span className="text-[10px] text-muted-foreground line-through">
                          {formatCurrency(priceInfo.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Hover overlay */}
                  <div className="absolute inset-0 rounded-lg bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
