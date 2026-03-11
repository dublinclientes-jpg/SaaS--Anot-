import { useRef, useEffect, useState, useCallback } from "react";
import { Search, X, Menu } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { motion, AnimatePresence } from "framer-motion";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";

interface Category {
  id: string;
  name: string;
}

interface StickyNavHeaderProps {
  logoUrl: string | null;
  storeName: string;
  categories: Category[];
  activeCategoryId: string | null;
  onCategorySelect: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onNavigate: (tab: "inicio" | "promocoes" | "pedidos" | "perfil") => void;
  activeNav?: string;
  customerName?: string;
  visible?: boolean;
  showSearch?: boolean;
  showTabs?: boolean;
}

export default function StickyNavHeader({
  logoUrl,
  storeName,
  categories,
  activeCategoryId,
  onCategorySelect,
  searchQuery,
  onSearchChange,
  onNavigate,
  activeNav = "inicio",
  customerName,
  visible = true,
  showSearch = true,
  showTabs = true,
}: StickyNavHeaderProps) {
  const isMobile = useIsMobile();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleCloseMenu = useCallback(() => setMenuOpen(false), []);
  useModalBackHandler(menuOpen, handleCloseMenu);

  // Auto-scroll to center the active tab
  useEffect(() => {
    if (!activeCategoryId || !tabsContainerRef.current) return;

    const selectedIndex = categories.findIndex((c) => c.id === activeCategoryId);
    if (selectedIndex >= 0 && tabRefs.current[selectedIndex]) {
      const container = tabsContainerRef.current;
      const tab = tabRefs.current[selectedIndex];

      if (tab) {
        const tabRect = tab.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const scrollLeft = tab.offsetLeft - (containerRect.width / 2) + (tabRect.width / 2);
        container.scrollTo({
          left: Math.max(0, scrollLeft),
          behavior: "smooth",
        });
      }
    }
  }, [activeCategoryId, categories, showTabs]);

  const handleMenuCategorySelect = (categoryId: string) => {
    setMenuOpen(false);
    onCategorySelect(categoryId);
  };

  // Animated underline indicator
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    if (!activeCategoryId || !tabsContainerRef.current) return;
    const idx = categories.findIndex((c) => c.id === activeCategoryId);
    const tab = tabRefs.current[idx];
    if (tab) {
      setIndicatorStyle({ left: tab.offsetLeft, width: tab.offsetWidth });
    }
  }, [activeCategoryId, categories, showTabs]);

  // Category tabs — large touch targets with animated underline
  const renderCategoryTabs = (maxW?: string) => (
    <div className={cn("w-full bg-card px-0 relative", maxW && `${maxW} mx-auto`)}>
      <button
        className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/70 p-1.5 z-10"
        aria-label="Menu de categorias"
        onClick={() => setMenuOpen(true)}
        style={maxW ? { left: "1.25rem" } : undefined}
      >
        <Menu className="w-6 h-6" strokeWidth={1.5} />
      </button>

      <div className="relative" style={{ marginLeft: 44 }}>
        <div
          ref={tabsContainerRef}
          className="flex overflow-x-auto scrollbar-hide relative"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {categories.map((category, index) => {
            const isActive = activeCategoryId === category.id;
            return (
              <div key={category.id} className="flex items-center">
                {index > 0 && (
                  <div className="h-5 w-[1px] bg-border/30 shrink-0" />
                )}
                <button
                  ref={(el) => { tabRefs.current[index] = el; }}
                  onClick={() => onCategorySelect(category.id)}
                  className={cn(
                    "relative px-5 py-4 whitespace-nowrap transition-colors min-h-[56px] flex items-center tracking-wide",
                    "text-[clamp(0.8125rem,2.2vw,0.9375rem)]",
                    isActive
                      ? "text-foreground font-bold"
                      : "text-muted-foreground font-medium hover:text-foreground"
                  )}
                >
                  {category.name.toUpperCase()}
                </button>
              </div>
            );
          })}
        </div>

        {/* Animated underline indicator */}
        {indicatorStyle && (
          <motion.div
            className="absolute bottom-0 h-[2.5px] bg-foreground rounded-full"
            animate={{
              left: indicatorStyle.left,
              width: indicatorStyle.width,
            }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            style={{ transform: 'translateZ(0)' }}
          />
        )}
      </div>
    </div>
  );

  // Search bar
  const renderSearchBar = (maxW?: string) => (
    <div className={cn("w-full px-4 py-2", maxW && `${maxW} mx-auto px-6`)}>
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/40" strokeWidth={1.5} />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Buscar na loja"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-11 pl-11 pr-10 bg-transparent rounded-full text-[16px] text-foreground border border-border/40 focus:outline-none focus:border-border placeholder:text-muted-foreground/40"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  // Categories bottom-sheet — same spring animation as LoyaltyWidget, auto-height
  const categoriesModal = (
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/40"
          onClick={() => setMenuOpen(false)}
          style={{ touchAction: "none" }}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 bg-background rounded-t-2xl flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Active category title */}
            <div className="px-6 pb-3 pt-1 shrink-0">
              <h2 className="text-base font-bold tracking-wide text-foreground uppercase text-center">
                Categorias
              </h2>
            </div>

            {/* Category list */}
            <div className="overflow-y-auto overscroll-contain px-6 pb-8">
              {categories.map((category, index) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <div key={category.id}>
                    {index > 0 && (
                      <div className="h-[1px] w-full bg-border" />
                    )}
                    <button
                      onClick={() => handleMenuCategorySelect(category.id)}
                      className={cn(
                        "w-full text-left py-4 text-[clamp(0.9375rem,2.8vw,1.125rem)] tracking-wide uppercase transition-colors",
                        isActive
                          ? "text-foreground font-bold"
                          : "text-muted-foreground/60 font-medium"
                      )}
                    >
                      {category.name.toUpperCase()}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!visible) return <>{categoriesModal}</>;

  // Use GPU-accelerated transform instead of max-height for smooth, flicker-free transitions.
  // The sections are always rendered but slide up/fade out when hidden — no layout recalc needed.
  return (
    <>
      <header className={cn("fixed left-0 right-0 z-50 bg-card shadow-sm", isMobile ? "top-0" : "top-12")}>
        {/* Search bar — slides via translateY */}
        <div
          className="will-change-transform"
          style={{
            transform: showSearch ? 'translateY(0)' : 'translateY(-100%)',
            opacity: showSearch ? 1 : 0,
            maxHeight: showSearch ? 60 : 0,
            transition: 'transform 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.25s ease-out, max-height 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            overflow: 'hidden',
            pointerEvents: showSearch ? 'auto' : 'none',
          }}
        >
          {renderSearchBar(isMobile ? undefined : "max-w-7xl")}
        </div>

        {/* Category tabs — slides via translateY */}
        <div
          className="will-change-transform"
          style={{
            transform: showTabs ? 'translateY(0)' : 'translateY(-100%)',
            opacity: showTabs ? 1 : 0,
            maxHeight: showTabs ? 70 : 0,
            transition: 'transform 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.25s ease-out, max-height 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            overflow: 'hidden',
            pointerEvents: showTabs ? 'auto' : 'none',
          }}
        >
          {renderCategoryTabs(isMobile ? undefined : "max-w-7xl")}
        </div>
      </header>
      {categoriesModal}
    </>
  );
}
