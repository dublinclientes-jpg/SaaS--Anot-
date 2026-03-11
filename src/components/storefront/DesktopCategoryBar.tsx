import { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown, Home, Percent, ScrollText, User } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { motion, AnimatePresence } from "framer-motion";

interface Category {
  id: string;
  name: string;
}

interface DesktopCategoryBarProps {
  logoUrl: string | null;
  storeName: string;
  categories: Category[];
  activeCategoryId: string | null;
  onCategorySelect: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onNavigate: (tab: "inicio" | "promocoes" | "pedidos" | "perfil") => void;
  activeNav?: string;
  visible: boolean;
}

export default function DesktopCategoryBar({
  logoUrl,
  storeName,
  categories,
  activeCategoryId,
  onCategorySelect,
  searchQuery,
  onSearchChange,
  onNavigate,
  activeNav = "inicio",
  visible,
}: DesktopCategoryBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeCategoryName = categories.find(c => c.id === activeCategoryId)?.name || "Lista de categorias";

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

  const navItems = [
    { id: "inicio" as const, label: "Início", icon: Home },
    { id: "promocoes" as const, label: "Promoções", icon: Percent },
    { id: "pedidos" as const, label: "Pedidos", icon: ScrollText },
    { id: "perfil" as const, label: "Perfil", icon: User },
  ];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border/30 shadow-md"
          initial={{ y: -70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -70, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <div className="max-w-7xl mx-auto flex items-center gap-4 px-6 h-14">
            {/* Logo small */}
            <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-white">
              {logoUrl ? (
                <OptimizedImage src={logoUrl} alt={storeName} aspectRatio="auto" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary text-primary-foreground font-bold text-xs">
                  {storeName.charAt(0)}
                </div>
              )}
            </div>

            {/* Category Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/60 rounded-lg text-sm font-medium border border-border/40 text-foreground"
              >
                <span className="truncate max-w-[200px]">{activeCategoryName}</span>
                <ChevronDown className={cn("w-4 h-4 flex-shrink-0 transition-transform", dropdownOpen && "rotate-180")} />
              </button>

              {dropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-72 bg-card rounded-xl border border-border shadow-xl z-50 max-h-96 overflow-y-auto py-1">
                  {categories.map(cat => (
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
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Busque por um produto"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full h-9 pl-10 pr-4 bg-muted/40 rounded-lg text-sm border border-border/40 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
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

            {/* Spacer */}
            <div className="flex-1" />

            {/* Nav links on the right */}
            <nav className="flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-all",
                      isActive
                        ? "text-primary border border-primary/30 bg-primary/5"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
