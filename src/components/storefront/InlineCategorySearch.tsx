import { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface Category {
  id: string;
  name: string;
}

interface InlineCategorySearchProps {
  categories: Category[];
  activeCategoryId: string | null;
  onCategorySelect: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function InlineCategorySearch({
  categories,
  activeCategoryId,
  onCategorySelect,
  searchQuery,
  onSearchChange,
}: InlineCategorySearchProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeCategoryName =
    categories.find((c) => c.id === activeCategoryId)?.name || "Lista de categorias";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleCategoryClick = (catId: string) => {
    onCategorySelect(catId);
    setDropdownOpen(false);
  };

  return (
    <div className="flex items-center gap-4 py-4">
      {/* Category Dropdown */}
      <div ref={dropdownRef} className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 px-4 py-2.5 bg-card rounded-lg text-sm font-medium border border-border/50 hover:border-border transition-colors text-foreground"
        >
          <span className="truncate max-w-[200px]">{activeCategoryName}</span>
          <ChevronDown
            className={cn(
              "w-4 h-4 flex-shrink-0 transition-transform",
              dropdownOpen && "rotate-180"
            )}
          />
        </button>

        {dropdownOpen && (
          <div className="absolute top-full left-0 mt-1 w-72 bg-card rounded-xl border border-border shadow-xl z-50 max-h-96 overflow-y-auto py-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className={cn(
                  "w-full text-left px-4 py-2.5 text-sm transition-colors",
                  cat.id === activeCategoryId
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-foreground hover:bg-muted/50"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative flex-1 max-w-lg">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Busque por um produto"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 pl-10 pr-4 bg-card rounded-lg text-sm border border-border/50 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
