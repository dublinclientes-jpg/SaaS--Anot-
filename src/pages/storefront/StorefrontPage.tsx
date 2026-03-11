// Storefront Page - CardapioWeb-inspired single-page scroll layout
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { useFavorites } from "@/hooks/useFavorites";
import { useStorefrontData, type Category, type Product } from "@/hooks/useStorefrontData";
import { useUnifiedProductFlow } from "@/hooks/useUnifiedProductFlow";

import { useStorefrontUI, createVirtualProducts, filterAndSortProducts } from "@/hooks/useStorefrontUI";
import { supabase } from "@/integrations/supabase/client";
import { useIsMobile } from "@/shared/hooks/use-mobile";

import { cn } from "@/shared/lib/utils";
import { getStorefrontThemeVars } from "@/shared/lib/storefrontTheme";
import { useQuery } from "@tanstack/react-query";

// Components
import StorefrontHeader from "@/components/storefront/StorefrontHeader";
import FeaturedProducts from "@/components/storefront/FeaturedProducts";
import PromotionsSection from "@/components/storefront/PromotionsSection";
import StorefrontSkeleton from "@/components/storefront/StorefrontSkeleton";
import InlineStickyNav from "@/components/storefront/InlineStickyNav";
import DesktopFixedNav from "@/components/storefront/DesktopFixedNav";
import CategorySection from "@/components/storefront/CategorySection";
import DesktopCartSidebar from "@/components/storefront/DesktopCartSidebar";

import ClosedOverlay from "@/components/storefront/ClosedOverlay";
import BottomNavigation from "@/components/storefront/BottomNavigation";
import AboutSection from "@/components/storefront/AboutSection";
import ProductDetailDrawer from "@/components/storefront/ProductDetailDrawer";
import UnifiedFlowDrawer from "@/components/storefront/UnifiedFlowDrawer";
import CartFloatingButton from "@/components/storefront/CartFloatingButton";
import ProductGrid from "@/components/storefront/ProductGrid";
import { useStorefrontCriticalAssets } from "@/hooks/useStorefrontCriticalAssets";
import { useStorefrontPrefetch } from "@/hooks/useStorefrontPrefetch";
import StorefrontAuthModal from "@/components/storefront/StorefrontAuthModal";
import { useCustomerSession, useIsCustomerLoggedIn } from "@/modules/auth/hooks/useCustomerSession";

import OrdersModal from "@/components/storefront/OrdersModal";
import ReviewsModal from "@/components/storefront/ReviewsModal";
import AboutModal from "@/components/storefront/AboutModal";

export default function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { totalItems, openCartDrawer } = useCart();
  const { setStoreData, isOpen: isStoreOpen } = useStoreStatus();
  const isMobile = useIsMobile();
  

  // Data fetching
  const { store, content, loading, updatedProductIds } = useStorefrontData(slug);

  const categories = content?.categories || [];
  const products = content?.products || [];
  const categoryHasOptions = content?.categoryHasOptions || new Map<string, boolean>();
  const primaryGroupItems = content?.primaryGroupItems || {};
  const reviewStats = content?.reviewStats;
  const flowStepsData = content?.flowStepsData || {};

  const criticalUrls = useMemo(
    () => [store?.banner_url, store?.logo_url],
    [store?.banner_url, store?.logo_url]
  );

  const { ready: criticalAssetsReady } = useStorefrontCriticalAssets({
    urls: criticalUrls,
    timeoutMs: 1200,
  });

  // UI state
  const ui = useStorefrontUI(
    store?.id,
    store?.schedule,
    store?.is_open_override ?? null,
    store?.open_hour ?? null,
    store?.close_hour ?? null
  );

  useStorefrontPrefetch({ categories, storeId: store?.id });
  const { favoritesCount } = useFavorites(store?.id);

   // Loyalty check (for bottom nav visibility) — cached to prevent flash on re-mount
  const { data: loyaltyEnabled = false } = useQuery({
    queryKey: ["loyalty-enabled", store?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("loyalty_settings")
        .select("is_enabled")
        .eq("store_id", store!.id)
        .eq("is_enabled", true)
        .maybeSingle();
      return !!data;
    },
    enabled: !!store?.id,
    staleTime: 5 * 60 * 1000,
  });

  // Auth & content modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const customerName = useCustomerSession((s) => s.customerName);
  const isCustomerLoggedIn = useIsCustomerLoggedIn();




  // Product flow
  const productFlow = useUnifiedProductFlow({
    categories,
    categoryHasOptions,
    isStoreOpen,
    storeId: store?.id,
    useUnifiedController: true,
  });

  // Virtual products
  const categoryProducts = useMemo(() => {
    return createVirtualProducts(categories, categoryHasOptions, primaryGroupItems);
  }, [categories, categoryHasOptions, primaryGroupItems]);

  const allProducts = useMemo(() => {
    const realProducts = products.map(p => ({ ...p, isVirtualProduct: false }));
    return [...realProducts, ...categoryProducts];
  }, [products, categoryProducts]);

  // Featured products
  const featuredProducts = useMemo(() => {
    return allProducts.filter(p => p.is_featured && !p.isVirtualProduct);
  }, [allProducts]);

  // Theme — fetch sidebar_color and generate CSS overrides for --primary
  const { data: themeData } = useQuery({
    queryKey: ["store-theme-color", store?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("v_public_stores")
        .select("sidebar_color")
        .eq("id", store!.id)
        .maybeSingle();
      return (data as any)?.sidebar_color as string | null;
    },
    enabled: !!store?.id,
    staleTime: 60 * 1000,
  });

  const storeThemeStyles = useMemo(() => getStorefrontThemeVars(themeData), [themeData]);

  // Paint body background to match storefront (prevents white strip bleed-through)
  useEffect(() => {
    const prev = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'hsl(var(--card))';
    return () => { document.body.style.backgroundColor = prev; };
  }, []);

  // Set store data
  useEffect(() => {
    if (store) {
      setStoreData({
        schedule: store.schedule,
        is_open_override: store.is_open_override,
        open_hour: store.open_hour,
        close_hour: store.close_hour,
      });
    }
  }, [store, setStoreData]);

  // --- Scroll-spy for category sync ---
  const categoryRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [visibleCategoryId, setVisibleCategoryId] = useState<string | null>(null);
  const scrollLockRef = useRef(false);


   // Scroll-spy for category sync (rAF-throttled)
  useEffect(() => {
    let rafId = 0;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      rafId = requestAnimationFrame(() => {
        ticking = false;

        // Scroll-spy: find active category by position (iterate in visual order)
        if (scrollLockRef.current || categories.length === 0) return;

        const headerOffset = 160;
        let activeCatId: string | null = null;

        for (const cat of categories) {
          const el = categoryRefs.current.get(cat.id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          if (top <= headerOffset) {
            activeCatId = cat.id;
          }
        }

        if (!activeCatId) {
          activeCatId = categories[0].id;
        }

        setVisibleCategoryId(activeCatId);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, [categories]);

  const setCategoryRef = useCallback((categoryId: string, el: HTMLDivElement | null) => {
    if (el) {
      categoryRefs.current.set(categoryId, el);
    } else {
      categoryRefs.current.delete(categoryId);
    }
  }, []);

  // Scroll to category on manual select
  const handleCategorySelect = useCallback((categoryId: string) => {
    setVisibleCategoryId(categoryId);
    scrollLockRef.current = true;

    const el = categoryRefs.current.get(categoryId);
    if (el) {
      const offset = isMobile ? 130 : 170;
      const targetY = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
    }

    setTimeout(() => { scrollLockRef.current = false; }, 800);
  }, [isMobile]);

  // Handlers
  const handlePizzaSizeSelect = useCallback((sizeId: string, sizeName: string, maxFlavors: number, basePrice: number, imageUrl: string | null) => {
    const catId = visibleCategoryId || categories[0]?.id;
    productFlow.handlePizzaSizeSelect(sizeId, sizeName, maxFlavors, basePrice, imageUrl, catId ?? undefined);
  }, [productFlow, visibleCategoryId, categories]);

  const handleStandardItemSelect = useCallback((item: any, size: any, price: number, quantity: number) => {
    const catId = visibleCategoryId || categories[0]?.id;
    productFlow.handleStandardItemSelect(item, size, price, quantity, catId);
  }, [productFlow, visibleCategoryId, categories]);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");
  const searchResults = useMemo(() => {
    if (!searchQuery) return null;
    return filterAndSortProducts(allProducts, {
      searchQuery,
      effectiveCategory: null,
      showPromoOnly: false,
      priceFilter: "all",
      sortOption: "default",
    });
  }, [allProducts, searchQuery]);

  // Products per category
  const productsByCategory = useMemo(() => {
    const map: Record<string, typeof allProducts> = {};
    categories.forEach(cat => {
      map[cat.id] = allProducts.filter(p => p.category_id === cat.id);
    });
    return map;
  }, [allProducts, categories]);

  // Nav handler for desktop header
  const handleNavigation = useCallback((tab: "inicio" | "promocoes" | "pedidos" | "perfil") => {
    if (tab === "inicio") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      ui.handleTabChange("cardapio");
    } else if (tab === "pedidos") {
      setOrdersModalOpen(true);
    } else if (tab === "promocoes") {
      navigate(`/cardapio/${slug}/promocoes`);
    } else if (tab === "perfil") {
      setAuthModalOpen(true);
    }
  }, [ui, navigate, slug]);

  // Loading — only wait for data, not asset preloading (show content ASAP)
  if (loading) {
    return <StorefrontSkeleton />;
  }

  if (!store) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Loja não encontrada</h1>
          <p className="text-muted-foreground">Verifique o link e tente novamente.</p>
        </div>
      </div>
    );
  }

  if (!content) {
    return <StorefrontSkeleton />;
  }

  const showCardapio = true;

  return (
    <div
      className="min-h-dvh w-full min-w-full bg-muted flex flex-col light font-storefront antialiased overflow-x-hidden"
      data-theme="light"
      style={storeThemeStyles}
    >
      {/* Desktop fixed nav bar - always visible, pushes content down */}
      {!isMobile && (
        <>
          <DesktopFixedNav
            onNavigate={handleNavigation}
            activeNav="inicio"
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
          <div className="h-12" />
        </>
      )}

      {!ui.storeStatus.isOpen && showCardapio && <ClosedOverlay nextOpeningTime={ui.nextOpeningTime} />}

      {/* Main Content */}
      <div className="flex-1 w-full">
        <div className={`${isMobile ? 'pb-24' : 'pb-8'}`}>
          {showCardapio && (
            <>
              {/* Store Header */}
              <div className="max-w-7xl mx-auto w-full md:px-4">
                <StorefrontHeader
                  store={store}
                  reviewStats={reviewStats}
                  onRatingClick={() => setReviewsModalOpen(true)}
                  onStoreInfoClick={() => setAboutModalOpen(true)}
                />
              </div>

              {/* Inline Sticky Nav — search + category tabs, sticks on scroll */}
              <InlineStickyNav
                categories={categories}
                activeCategoryId={visibleCategoryId}
                onCategorySelect={handleCategorySelect}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />

              {/* Content area with sidebar */}
              <div className="flex max-w-7xl mx-auto w-full">
                {/* Left content */}
                <div className="flex-1 min-w-0">

                  {/* Search Results */}
                  {searchQuery ? (
                    <div className="px-4 py-4">
                      <h2 className="text-lg font-bold text-foreground mb-3">
                        Resultados para "{searchQuery}"
                      </h2>
                      {searchResults && searchResults.length > 0 ? (
                        <ProductGrid
                          products={searchResults}
                          onProductClick={productFlow.handleProductClick}
                          updatedProductIds={updatedProductIds}
                          storeId={store.id}
                          showFavorites={true}
                          displayMode="list"
                        />
                      ) : (
                        <div className="py-12 text-center">
                          <p className="text-muted-foreground">Nenhum produto encontrado</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Promotions Section */}
                      {store.id && <PromotionsSection storeId={store.id} />}

                      {/* Featured / Destaques */}
                      {featuredProducts.length > 0 && (
                        <FeaturedProducts products={featuredProducts} onProductClick={productFlow.handleProductClick} />
                      )}

                      {/* All Categories Stacked */}
                      {categories.map((category) => (
                        <CategorySection
                          key={category.id}
                          ref={(el) => setCategoryRef(category.id, el)}
                          categoryId={category.id}
                          categoryName={category.name}
                          categoryType={category.category_type}
                          categoryImageUrl={category.image_url}
                          displayMode="list"
                          allowQuantitySelector={category.allow_quantity_selector}
                          storeId={store.id}
                          isStoreOpen={isStoreOpen}
                          products={productsByCategory[category.id] || []}
                          updatedProductIds={updatedProductIds}
                          onProductClick={productFlow.handleProductClick}
                          onPizzaSizeSelect={handlePizzaSizeSelect}
                          onStandardItemSelect={handleStandardItemSelect}
                        />
                      ))}
                    </>
                  )}
                </div>

                {/* Desktop Cart Sidebar - only next to menu content */}
                {!isMobile && (
                  <div className="hidden lg:block pl-4 pt-4">
                    <DesktopCartSidebar />
                  </div>
                )}
              </div>
            </>
          )}


        </div>
      </div>

      {/* Bottom Navigation - Mobile only */}
      <BottomNavigation
        activeTab={ui.activeTab}
        onTabChange={ui.handleTabChange}
        showLoyalty={loyaltyEnabled}
        onProfileClick={() => setAuthModalOpen(true)}
      />

      {/* Floating Cart Button - Mobile only */}
      {slug && isMobile && <CartFloatingButton totalItems={totalItems} storeSlug={slug} />}

      {/* Unified Flow Drawer */}
      {productFlow.showUnifiedFlow && productFlow.selectedProduct && productFlow.selectedCategory && store && (
        <UnifiedFlowDrawer
          open={productFlow.showUnifiedFlow}
          onClose={productFlow.closeUnifiedFlow}
          storeId={store.id}
          categoryId={productFlow.selectedCategory.id}
          categoryName={productFlow.selectedCategory.name}
          categoryType={productFlow.categoryType === "pizza" ? "pizza" : "standard"}
          product={productFlow.categoryType !== "pizza" ? productFlow.selectedProduct : undefined}
          sizeId={productFlow.selectedPizzaSize?.id}
          sizeName={productFlow.selectedPizzaSize?.name}
          sizeImageUrl={productFlow.selectedPizzaSize?.imageUrl}
          maxFlavors={productFlow.selectedPizzaSize?.maxFlavors}
          basePrice={productFlow.selectedPizzaSize?.basePrice ?? productFlow.selectedProduct.price}
        />
      )}

      {productFlow.simpleProduct && store && (
        <ProductDetailDrawer
          product={productFlow.simpleProduct}
          categoryName={productFlow.simpleProductCategoryName}
          storeId={store.id}
          isOpen={productFlow.showProductDetailDrawer}
          onClose={productFlow.closeProductDetailDrawer}
          onNavigateToCategory={(categoryId) => {
            handleCategorySelect(categoryId);
          }}
        />
      )}

      {/* Auth Modal — only mount when open */}
      {store && authModalOpen && (
        <StorefrontAuthModal
          open={authModalOpen}
          onOpenChange={setAuthModalOpen}
          storeId={store.id}
        />
      )}

      {/* Orders Modal — only mount when open */}
      {store && ordersModalOpen && (
        <OrdersModal
          open={ordersModalOpen}
          onOpenChange={setOrdersModalOpen}
          storeId={store.id}
          storeName={store.name}
        />
      )}

      {/* Reviews Modal — only mount when open */}
      {store && reviewsModalOpen && (
        <ReviewsModal
          open={reviewsModalOpen}
          onOpenChange={setReviewsModalOpen}
          storeId={store.id}
          storeName={store.name}
        />
      )}

      {/* About Modal — only mount when open */}
      {store && aboutModalOpen && (
        <AboutModal
          open={aboutModalOpen}
          onOpenChange={setAboutModalOpen}
          store={store}
        />
      )}
    </div>
  );
}
