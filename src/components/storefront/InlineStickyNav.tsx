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

interface InlineStickyNavProps {
  categories: Category[];
  activeCategoryId: string | null;
  onCategorySelect: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function InlineStickyNav({
  categories,
  activeCategoryId,
  onCategorySelect,
  searchQuery,
  onSearchChange,
}: InlineStickyNavProps) {
  const isMobile = useIsMobile();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  const handleCloseMenu = useCallback(() => setMenuOpen(false), []);
  useModalBackHandler(menuOpen, handleCloseMenu);

  // Detect when the bar is in sticky mode using IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsStuck(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: isMobile ? "0px" : "-49px 0px 0px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isMobile]);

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
        const scrollLeft = tab.offsetLeft - containerRect.width / 2 + tabRect.width / 2;
        container.scrollTo({
          left: Math.max(0, scrollLeft),
          behavior: "smooth",
        });
      }
    }
  }, [activeCategoryId, categories]);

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
  }, [activeCategoryId, categories]);

  // Categories bottom-sheet modal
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
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>
            <div className="px-6 pb-3 pt-1 shrink-0">
              <h2 className="text-base font-bold tracking-wide text-foreground uppercase text-center">
                Categorias
              </h2>
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-8">
              {categories.map((category, index) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <div key={category.id}>
                    {index > 0 && <div className="h-[1px] w-full bg-border" />}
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

  return (
    <>
      {/* Sentinel element — when this scrolls out of view, the bar is "stuck" */}
      <div ref={sentinelRef} className="h-0 w-full" aria-hidden />

      <div
        className={cn(
          "sticky z-40 bg-card transition-shadow duration-300",
          isMobile ? "top-0" : "top-12",
          isStuck ? "shadow-[0_2px_12px_rgba(0,0,0,0.08)]" : ""
        )}
      >
        {/* Search bar */}
        <div className={cn("w-full px-4 py-2.5", !isMobile && "max-w-7xl mx-auto px-6")}>
          <div className="relative">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/50"
              strokeWidth={1.5}
            />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Pesquisar Produtos por Nome ou descrição"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-11 pl-11 pr-10 bg-transparent rounded-full text-[16px] text-foreground border border-border/60 focus:outline-none focus:border-foreground/30 placeholder:text-muted-foreground/50 transition-colors"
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

        {/* Category tabs */}
        <div className={cn("w-full bg-card relative border-b border-border/30", !isMobile && "max-w-7xl mx-auto")}>
          {/* Menu hamburger button - mobile only */}
          {isMobile && (
            <button
              className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/70 p-1.5 z-10"
              aria-label="Menu de categorias"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          )}

          <div className="relative" style={isMobile ? { marginLeft: 44 } : undefined}>
            <div
              ref={tabsContainerRef}
              className="flex overflow-x-auto scrollbar-hide relative"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {categories.map((category, index) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <div key={category.id} className="flex items-center">
                    {index > 0 && <div className="h-5 w-[1px] bg-border/30 shrink-0" />}
                    <button
                      ref={(el) => {
                        tabRefs.current[index] = el;
                      }}
                      onClick={() => onCategorySelect(category.id)}
                      className={cn(
                        "relative px-4 md:px-5 py-3.5 whitespace-nowrap transition-colors min-h-[48px] flex items-center tracking-wide",
                        "text-[clamp(0.8125rem,2.2vw,0.9375rem)]",
                        isActive
                          ? "text-primary font-bold"
                          : "text-muted-foreground font-medium hover:text-foreground"
                      )}
                    >
                      {category.name}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Animated underline indicator */}
            {indicatorStyle && (
              <motion.div
                className="absolute bottom-0 h-[2.5px] bg-primary rounded-full"
                animate={{
                  left: indicatorStyle.left,
                  width: indicatorStyle.width,
                }}
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
                style={{ transform: "translateZ(0)" }}
              />
            )}
          </div>
        </div>
      </div>

      {categoriesModal}
    </>
  );
}
