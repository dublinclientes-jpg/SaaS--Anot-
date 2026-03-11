import { useRef, useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Pizza, Coffee, Utensils, IceCream, Sandwich, Wine, Salad, Beef, Fish, Cake } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

interface CategoryTabsProps {
  categories: Category[];
  activeCategory: string | null;
  onCategoryChange: (categoryId: string) => void;
  enableMorphAnimation?: boolean;
}

// Map category names/slugs to icons
const getCategoryIcon = (name: string, slug: string) => {
  const lower = (name + slug).toLowerCase();
  if (lower.includes('pizza')) return Pizza;
  if (lower.includes('bebida') || lower.includes('drink')) return Coffee;
  if (lower.includes('acai') || lower.includes('açaí') || lower.includes('sorvete') || lower.includes('ice')) return IceCream;
  if (lower.includes('burger') || lower.includes('hambur') || lower.includes('lanche')) return Sandwich;
  if (lower.includes('vinho') || lower.includes('wine')) return Wine;
  if (lower.includes('salada') || lower.includes('salad')) return Salad;
  if (lower.includes('carne') || lower.includes('beef') || lower.includes('churrasco')) return Beef;
  if (lower.includes('peixe') || lower.includes('fish') || lower.includes('frutos')) return Fish;
  if (lower.includes('sobremesa') || lower.includes('doce') || lower.includes('dessert')) return Cake;
  return Utensils;
};

export default function CategoryTabs({ 
  categories, 
  activeCategory, 
  onCategoryChange,
}: CategoryTabsProps) {
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number } | null>(null);

  // Update indicator position when active category changes
  useEffect(() => {
    const selectedIndex = categories.findIndex((c) => c.id === activeCategory);
    if (selectedIndex >= 0 && tabsRef.current[selectedIndex] && containerRef.current) {
      const container = containerRef.current;
      const tab = tabsRef.current[selectedIndex];
      
      if (tab) {
        const tabRect = tab.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        // Calculate position relative to scrollable container
        const left = tab.offsetLeft;
        const width = tabRect.width;
        
        setIndicatorStyle({ left, width });
        
        // Auto-scroll to center the active tab
        const scrollLeft = tab.offsetLeft - (containerRect.width / 2) + (tabRect.width / 2);
        container.scrollTo({
          left: Math.max(0, scrollLeft),
          behavior: 'smooth'
        });
      }
    }
  }, [activeCategory, categories]);

  if (categories.length === 0) return null;

  return (
    <div className="sticky top-0 z-10 bg-background font-storefront py-1">
      <div 
        ref={containerRef} 
        className="relative flex whitespace-nowrap px-3 py-3 gap-2 overflow-x-auto scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Sliding indicator */}
        <div
          className={cn(
            "absolute top-3 h-[calc(100%-24px)] bg-primary rounded-full shadow-md transition-all duration-300 ease-out",
            indicatorStyle ? 'opacity-100' : 'opacity-0'
          )}
          style={{
            left: indicatorStyle?.left ?? 0,
            width: indicatorStyle?.width ?? 0,
            transform: 'translateZ(0)',
          }}
        />
        
        {categories.map((category, index) => {
          const isActive = activeCategory === category.id;
          const Icon = getCategoryIcon(category.name, category.slug);
          
          return (
            <button
              key={category.id}
              ref={(el) => { tabsRef.current[index] = el; }}
              className={cn(
                "relative z-10 flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full whitespace-nowrap",
                "transition-all duration-300 ease-out active:scale-95",
                isActive
                  ? "text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-card/80 shadow-sm"
              )}
              onClick={() => onCategoryChange(category.id)}
            >
              <Icon className="w-4 h-4" />
              {category.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
