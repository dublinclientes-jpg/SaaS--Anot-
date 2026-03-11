import { cn } from "@/shared/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Package } from "lucide-react";

interface PDVCategory {
  id: string;
  name: string;
  icon?: string | null;
  productCount?: number;
}

interface PDVCategorySidebarProps {
  categories: PDVCategory[];
  activeCategory: string;
  onCategorySelect: (categoryId: string) => void;
}

export function PDVCategorySidebar({
  categories,
  activeCategory,
  onCategorySelect,
}: PDVCategorySidebarProps) {
  return (
    <div className="w-36 flex-shrink-0 bg-card border rounded-lg flex flex-col">
      <div className="p-2 border-b">
        <h3 className="font-medium text-[10px] text-muted-foreground uppercase tracking-wide">
          Categorias
        </h3>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-1.5 space-y-0.5">
          {/* All products button */}
          <button
            onClick={() => onCategorySelect("all")}
            className={cn(
              "w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-all text-xs",
              activeCategory === "all"
                ? "bg-primary text-primary-foreground font-medium"
                : "hover:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <Package className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">Todos</span>
          </button>
          
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => onCategorySelect(category.id)}
              className={cn(
                "w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-all text-xs",
                activeCategory === category.id
                  ? "bg-primary text-primary-foreground font-medium"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {category.icon ? (
                <span className="text-sm flex-shrink-0">{category.icon}</span>
              ) : (
                <Package className="w-3.5 h-3.5 flex-shrink-0" />
              )}
              <span className="truncate">{category.name}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
