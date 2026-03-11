/**
 * PromotionsModal — Modal listing active store promotions.
 * Now powered by the store_promotions table.
 */
import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Percent, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import anotoMascot from "@/assets/anoto-mascot.png";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";

interface Promotion {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  original_price: number | null;
  promotional_price: number | null;
  badge_text: string | null;
}

interface PromotionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  onProductClick?: (promo: Promotion) => void;
}

export default function PromotionsModal({ open, onOpenChange, storeId, onProductClick }: PromotionsModalProps) {
  const isMobile = useIsMobile();
  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  useModalBackHandler(open, handleClose);

  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["store-promotions-modal", storeId],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data } = await supabase
        .from("store_promotions")
        .select("id, title, description, image_url, original_price, promotional_price, badge_text, starts_at, ends_at")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("display_order");
      return (data || []).filter((p: any) => {
        if (p.starts_at && new Date(p.starts_at) > new Date(now)) return false;
        if (p.ends_at && new Date(p.ends_at) < new Date(now)) return false;
        return true;
      }) as Promotion[];
    },
    enabled: open && !!storeId,
  });

  const discount = (original: number, promo: number) => {
    if (!original || original <= 0) return 0;
    return Math.round(((original - promo) / original) * 100);
  };

  const promoList = (
    <>
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : promotions.length === 0 ? (
        <div className="text-center py-8">
          <motion.img
            src={anotoMascot}
            alt="Sem promoções"
            className="w-24 h-24 mx-auto mb-4 object-contain"
            animate={{ rotate: [-5, 5, -5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <h3 className="font-semibold text-foreground mb-1">Sem promoções no momento</h3>
          <p className="text-sm text-muted-foreground">
            Fique de olho, novas promoções podem aparecer a qualquer momento!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {promotions.map((promo, i) => {
            const hasDiscount = promo.original_price && promo.promotional_price && promo.promotional_price < promo.original_price;
            return (
              <motion.button
                key={promo.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => {
                  onProductClick?.(promo);
                  onOpenChange(false);
                }}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left"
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
              </motion.button>
            );
          })}
        </div>
      )}
    </>
  );

  if (isMobile) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
            style={{ touchAction: "none" }}
            onTouchMove={(e) => e.preventDefault()}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed inset-0 bg-card flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-border/50 shrink-0">
                <div className="flex items-center gap-2">
                  <Percent className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold text-foreground">Promoções</h2>
                </div>
                <button
                  onClick={() => onOpenChange(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-safe">
                {promoList}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Percent className="w-5 h-5 text-primary" />
            Promoções
          </DialogTitle>
        </DialogHeader>
        {promoList}
      </DialogContent>
    </Dialog>
  );
}
