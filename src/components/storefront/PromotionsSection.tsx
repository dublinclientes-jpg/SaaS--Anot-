/**
 * PromotionsSection — Horizontal scroll cards for storefront.
 * Displayed between the sticky nav and the category listings.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { Percent } from "lucide-react";

interface Promotion {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  original_price: number | null;
  promotional_price: number | null;
  badge_text: string | null;
  is_featured: boolean;
}

interface PromotionsSectionProps {
  storeId: string;
  onProductClick?: (promo: Promotion) => void;
}

export default function PromotionsSection({ storeId, onProductClick }: PromotionsSectionProps) {
  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["store-promotions", storeId],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("store_promotions")
        .select("id, title, description, image_url, original_price, promotional_price, badge_text, is_featured, starts_at, ends_at")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("display_order");

      if (error) throw error;

      // Filter by date range client-side for simplicity
      return (data || []).filter((p: any) => {
        if (p.starts_at && new Date(p.starts_at) > new Date(now)) return false;
        if (p.ends_at && new Date(p.ends_at) < new Date(now)) return false;
        return true;
      }) as Promotion[];
    },
    enabled: !!storeId,
    staleTime: 30 * 1000,
  });

  if (isLoading) {
    return (
      <div className="px-4 py-3">
        <div className="flex gap-3 overflow-hidden">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="w-56 h-44 rounded-xl shrink-0" />
          ))}
        </div>
      </div>
    );
  }

  if (!promotions.length) return null;

  const discount = (original: number, promo: number) => {
    if (!original || original <= 0) return 0;
    return Math.round(((original - promo) / original) * 100);
  };

  return (
    <section className="py-3">
      {/* Section header */}
      <div className="flex items-center gap-2 px-4 mb-2.5">
        <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
          <Percent className="w-3.5 h-3.5 text-primary" />
        </div>
        <h2 className="text-sm font-bold text-foreground tracking-tight">Promoções</h2>
      </div>

      {/* Horizontal scroll */}
      <div className="flex gap-3 overflow-x-auto scrollbar-none px-4 pb-1 snap-x snap-mandatory">
        {promotions.map((promo) => {
          const hasDiscount = promo.original_price && promo.promotional_price && promo.promotional_price < promo.original_price;

          return (
            <button
              key={promo.id}
              onClick={() => onProductClick?.(promo)}
              className={cn(
                "flex-shrink-0 snap-start w-52 rounded-xl border border-border/50 bg-card overflow-hidden",
                "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)]",
                "hover:shadow-md hover:border-primary/20 transition-all duration-200",
                "active:scale-[0.98] text-left group"
              )}
            >
              {/* Image */}
              <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                <OptimizedImage
                  src={promo.image_url}
                  alt={promo.title}
                  aspectRatio="auto"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {/* Badge */}
                {promo.badge_text && (
                  <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                    {promo.badge_text}
                  </span>
                )}
                {/* Discount badge */}
                {hasDiscount && !promo.badge_text && (
                  <span className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                    -{discount(promo.original_price!, promo.promotional_price!)}%
                  </span>
                )}
                {/* Featured */}
                {promo.is_featured && (
                  <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                    Destaque
                  </span>
                )}
              </div>

              {/* Content */}
              <div className="p-3">
                <p className="text-xs font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                  {promo.title}
                </p>
                {promo.description && (
                  <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                    {promo.description}
                  </p>
                )}
                {/* Prices */}
                {(promo.original_price || promo.promotional_price) && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {hasDiscount && (
                      <span className="text-[10px] text-muted-foreground line-through">
                        R$ {promo.original_price!.toFixed(2)}
                      </span>
                    )}
                    <span className="text-xs font-bold text-primary">
                      R$ {(promo.promotional_price || promo.original_price)!.toFixed(2)}
                    </span>
                  </div>
                )}
                {/* CTA */}
                <p className="text-[9px] font-semibold text-primary mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  Ver oferta →
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
