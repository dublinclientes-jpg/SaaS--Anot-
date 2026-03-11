import { useState, useMemo } from "react";
import { Search, Tag, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { Category, OptionItem, OptionGroup, getItemPrice } from "@/hooks/usePDVData";

interface PDVProductsPanelProps {
  allDisplayItems: OptionItem[];
  allDisplayCategories: Category[];
  getSecondaryGroups: (categoryId: string) => OptionGroup[];
  onProductClick: (item: OptionItem) => void;
}

export function PDVProductsPanel({
  allDisplayItems,
  allDisplayCategories,
  getSecondaryGroups,
  onProductClick,
}: PDVProductsPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filteredItems = useMemo(() => allDisplayItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "all" || item.category_id === activeCategory;
    return matchesSearch && matchesCategory;
  }), [allDisplayItems, searchQuery, activeCategory]);

  const categoryItemCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allDisplayItems.forEach(item => {
      if (item.category_id) {
        counts[item.category_id] = (counts[item.category_id] || 0) + 1;
      }
    });
    return counts;
  }, [allDisplayItems]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-card border rounded-lg overflow-hidden">
      {/* Search */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar produto... (F3)"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/50 border-0 focus-visible:ring-1"
          />
        </div>
      </div>

      {/* Category Chips */}
      <div className="px-3 py-2 border-b flex gap-1.5 overflow-x-auto scrollbar-hide">
        <button
          onClick={() => setActiveCategory("all")}
          className={cn(
            "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0",
            activeCategory === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          )}
        >
          Todos ({allDisplayItems.length})
        </button>
        {allDisplayCategories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0",
              activeCategory === cat.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {cat.icon && <span className="mr-1">{cat.icon}</span>}
            {cat.name} ({categoryItemCounts[cat.id] || 0})
          </button>
        ))}
      </div>
      
      {/* Products Grid */}
      <ScrollArea className="flex-1 p-3">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Package className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm font-medium">Nenhum produto encontrado</p>
            {searchQuery && (
              <p className="text-xs mt-1">Tente buscar por outro termo</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
            {filteredItems.map(item => {
              const price = getItemPrice(item);
              const hasPromo = item.promotional_price !== null && price === item.promotional_price;
              const isInventoryItem = item.id.startsWith('inv-');
              const isRegularProduct = item.id.startsWith('prod-');
              const hasComplements = !isInventoryItem && !isRegularProduct && getSecondaryGroups(item.category_id || "").length > 0;
              const hasVariations = item.variations && item.variations.length > 0;
              
              return (
                <button
                  key={item.id}
                  onClick={() => onProductClick(item)}
                  className={cn(
                    "group relative flex flex-col p-2.5 rounded-lg border bg-background text-left",
                    "hover:border-primary hover:shadow-md transition-all",
                    "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                  )}
                >
                  {/* Badges */}
                  <div className="absolute top-1.5 right-1.5 flex flex-col gap-0.5 z-10">
                    {isInventoryItem && (
                      <Badge variant="secondary" className="text-[8px] px-1 py-0">Estoque</Badge>
                    )}
                    {hasComplements && (
                      <Badge className="text-[8px] px-1 py-0">+Opções</Badge>
                    )}
                    {hasVariations && (
                      <Badge variant="outline" className="text-[8px] px-1 py-0 bg-background border-primary text-primary">
                        <Tag className="w-2 h-2 mr-0.5" />
                        {item.variations!.length}
                      </Badge>
                    )}
                  </div>

                  {/* Image */}
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-16 object-cover rounded-md mb-2"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-16 bg-muted rounded-md mb-2 flex items-center justify-center">
                      <Package className="w-5 h-5 text-muted-foreground/40" />
                    </div>
                  )}

                  {/* Info */}
                  <p className="font-medium text-xs line-clamp-2 mb-auto leading-tight">{item.name}</p>
                  
                  <div className="mt-1.5">
                    {hasVariations ? (
                      <p className="text-primary font-semibold text-xs">
                        a partir de {formatCurrency(Math.min(...item.variations!.map(v => v.price)))}
                      </p>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <p className="text-primary font-bold text-sm">{formatCurrency(price)}</p>
                        {hasPromo && (
                          <p className="text-[10px] text-muted-foreground line-through">
                            {formatCurrency(item.additional_price)}
                          </p>
                        )}
                      </div>
                    )}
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
