/**
 * PromotionsPage — Standalone page listing active store promotions.
 * Now powered by the store_promotions table.
 */
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Percent, ArrowLeft } from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import anotoMascot from "@/assets/anoto-mascot.png";

interface Promotion {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  original_price: number | null;
  promotional_price: number | null;
  badge_text: string | null;
}

export default function PromotionsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: storeId } = useQuery({
    queryKey: ["store-id-by-slug", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("v_public_stores")
        .select("id")
        .eq("slug", slug!)
        .single();
      return data?.id || null;
    },
    enabled: !!slug,
  });

  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["store-promotions-page", storeId],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data } = await supabase
        .from("store_promotions")
        .select("id, title, description, image_url, original_price, promotional_price, badge_text, starts_at, ends_at")
        .eq("store_id", storeId!)
        .eq("is_active", true)
        .order("display_order");
      return (data || []).filter((p: any) => {
        if (p.starts_at && new Date(p.starts_at) > new Date(now)) return false;
        if (p.ends_at && new Date(p.ends_at) < new Date(now)) return false;
        return true;
      }) as Promotion[];
    },
    enabled: !!storeId,
  });

  const discount = (original: number, promo: number) => {
    if (!original || original <= 0) return 0;
    return Math.round(((original - promo) / original) * 100);
  };

  return (
    <div className="min-h-dvh bg-card flex flex-col font-storefront antialiased">
      <header className="sticky top-0 z-50 bg-card border-b border-border/50 shrink-0">
        <div className="flex items-center gap-3 px-4 py-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/cardapio/${slug}`)} className="shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Percent className="w-5 h-5 text-primary" />
            <h1 className="text-base font-bold text-foreground">Promoções</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-lg mx-auto w-full">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : promotions.length === 0 ? (
          <div className="text-center py-12">
            <img src={anotoMascot} alt="Sem promoções" className="w-24 h-24 mx-auto mb-4 object-contain" />
            <h3 className="font-semibold text-foreground mb-1">Sem promoções no momento</h3>
            <p className="text-sm text-muted-foreground">
              Fique de olho, novas promoções podem aparecer a qualquer momento!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {promotions.map((promo) => {
              const hasDiscount = promo.original_price && promo.promotional_price && promo.promotional_price < promo.original_price;
              return (
                <div
                  key={promo.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    <OptimizedImage src={promo.image_url} alt={promo.title} aspectRatio="auto" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{promo.title}</p>
                    {(promo.original_price || promo.promotional_price) && (
                      <div className="flex items-center gap-2 mt-1">
                        {hasDiscount && (
                          <span className="text-sm text-muted-foreground line-through">
                            R$ {promo.original_price!.toFixed(2)}
                          </span>
                        )}
                        <span className="font-bold text-primary">
                          R$ {(promo.promotional_price || promo.original_price)!.toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                  {hasDiscount && (
                    <div className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-full flex-shrink-0">
                      -{discount(promo.original_price!, promo.promotional_price!)}%
                    </div>
                  )}
                  {promo.badge_text && !hasDiscount && (
                    <div className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-full flex-shrink-0">
                      {promo.badge_text}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
