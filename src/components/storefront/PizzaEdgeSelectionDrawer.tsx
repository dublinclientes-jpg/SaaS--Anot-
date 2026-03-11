import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/shared/lib/formatters";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/utils";

interface EdgeWithPrice {
  id: string;
  name: string;
  price: number;
}

interface PizzaEdgeSelectionDrawerProps {
  open: boolean;
  onClose: () => void;
  categoryId: string;
  sizeId: string;
  sizeName: string;
  onComplete: (edge: EdgeWithPrice | null) => void;
  onSkip: () => void;
}

async function fetchEdgesWithPrices(categoryId: string, sizeId: string) {
  const { data: edges } = await supabase
    .from("pizza_edges")
    .select("id, name")
    .eq("category_id", categoryId)
    .eq("is_active", true)
    .order("display_order");

  if (!edges?.length) return [];
  const edgeIds = edges.map(e => e.id);
  const { data: prices } = await supabase
    .from("item_prices")
    .select("item_id, price")
    .in("item_id", edgeIds)
    .eq("size_id", sizeId)
    .eq("item_type", "edge")
    .eq("is_available", true);

  const priceMap = new Map((prices || []).map((p: any) => [p.item_id, p.price || 0]));
  return edges
    .filter(e => priceMap.has(e.id))
    .map((edge: any) => ({
      id: edge.id,
      name: edge.name,
      price: priceMap.get(edge.id) || 0,
    }));
}

export function PizzaEdgeSelectionDrawer({
  open,
  onClose,
  categoryId,
  sizeId,
  sizeName,
  onComplete,
  onSkip,
}: PizzaEdgeSelectionDrawerProps) {
  const [selectedEdge, setSelectedEdge] = useState<EdgeWithPrice | null>(null);

  const { data: edges = [], isLoading } = useQuery({
    queryKey: ["pizza-edges", categoryId, sizeId],
    queryFn: () => fetchEdgesWithPrices(categoryId, sizeId),
    enabled: open && !!sizeId,
  });

  // Reset when drawer opens
  useEffect(() => {
    if (open) {
      setSelectedEdge(null);
    }
  }, [open]);

  // Auto-skip if no edges available after loading
  useEffect(() => {
    if (open && !isLoading && edges.length === 0) {
      onSkip();
    }
  }, [open, isLoading, edges.length, onSkip]);

  const handleConfirm = () => {
    onComplete(selectedEdge);
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 z-50"
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300, delay: 0.1 }}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] bg-muted rounded-t-3xl flex flex-col"
          >
            {/* Header */}
            <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-border">
              {/* Handle */}
              <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-4" />
              
              <div className="flex items-center justify-between">
                <button
                  onClick={onClose}
                  className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-foreground" />
                </button>
                
                <div className="text-center flex-1">
                  <h2 className="font-bold text-lg text-foreground">Escolha a Borda</h2>
                  <p className="text-sm text-muted-foreground">{sizeName}</p>
                </div>
                
                <button
                  onClick={onClose}
                  className="p-2 -mr-2 hover:bg-muted rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Edges List */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3">
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : edges.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">🍕</div>
                  <p className="text-muted-foreground">Nenhuma borda disponível</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Sem borda option */}
                  <button
                    onClick={() => setSelectedEdge(null)}
                    className={cn(
                      "w-full flex items-center justify-between p-4 rounded-xl transition-all",
                      selectedEdge === null
                        ? "bg-primary/10 border-2 border-primary"
                        : "bg-card border border-border hover:border-muted-foreground/30"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🚫</span>
                      <span className="font-medium text-[15px] text-foreground">Sem borda</span>
                    </div>
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                      selectedEdge === null
                        ? "bg-primary border-primary"
                        : "border-muted-foreground/30"
                    )}>
                      {selectedEdge === null && <Check className="w-4 h-4 text-primary-foreground" />}
                    </div>
                  </button>

                  {edges.map((edge) => {
                    const isSelected = selectedEdge?.id === edge.id;
                    
                    return (
                      <button
                        key={edge.id}
                        onClick={() => setSelectedEdge(edge)}
                        className={cn(
                          "w-full flex items-center justify-between p-4 rounded-xl transition-all",
                          isSelected
                            ? "bg-primary/10 border-2 border-primary"
                            : "bg-card border border-border hover:border-muted-foreground/30"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">🧀</span>
                          <div className="text-left">
                            <h4 className="font-medium text-[15px] text-foreground">{edge.name}</h4>
                            {edge.price > 0 && (
                              <span className="text-sm text-primary font-semibold">
                                +{formatCurrency(edge.price)}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className={cn(
                          "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                          isSelected
                            ? "bg-primary border-primary"
                            : "border-muted-foreground/30"
                        )}>
                          {isSelected && <Check className="w-4 h-4 text-primary-foreground" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 p-4 border-t border-border bg-muted space-y-2">
              <Button
                onClick={handleConfirm}
                className="w-full h-14 text-lg font-bold"
              >
                {selectedEdge ? (
                  <>
                    Confirmar • {selectedEdge.price > 0 ? `+${formatCurrency(selectedEdge.price)}` : "Grátis"}
                  </>
                ) : (
                  "Continuar sem borda"
                )}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
