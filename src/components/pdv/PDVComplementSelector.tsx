import { useState } from "react";
import { Plus, Minus, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

export interface ComplementGroup {
  id: string;
  name: string;
  isRequired: boolean;
  selectionType: "single" | "multiple";
  minSelections: number;
  maxSelections: number | null;
  items: ComplementItem[];
}

export interface ComplementItem {
  id: string;
  name: string;
  price: number;
  image_url?: string | null;
}

interface PDVComplementSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productPrice: number;
  productImage?: string | null;
  groups: ComplementGroup[];
  onConfirm: (selections: Map<string, number>) => void;
}

export function PDVComplementSelector({
  isOpen,
  onClose,
  productName,
  productPrice,
  productImage,
  groups,
  onConfirm,
}: PDVComplementSelectorProps) {
  const [selections, setSelections] = useState<Map<string, number>>(new Map());

  const getGroupSelectionCount = (groupId: string) => {
    return groups
      .find((g) => g.id === groupId)
      ?.items.reduce((sum, item) => sum + (selections.get(item.id) || 0), 0) || 0;
  };

  const toggleSingleSelection = (item: ComplementItem, group: ComplementGroup) => {
    setSelections((prev) => {
      const next = new Map(prev);
      // Clear other selections in this group
      group.items.forEach((i) => {
        if (i.id !== item.id) next.delete(i.id);
      });
      // Toggle current
      if (next.get(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, 1);
      }
      return next;
    });
  };

  const updateMultipleSelection = (item: ComplementItem, group: ComplementGroup, delta: number) => {
    setSelections((prev) => {
      const next = new Map(prev);
      const current = next.get(item.id) || 0;
      const newQty = Math.max(0, current + delta);
      
      // Check max selections
      if (delta > 0 && group.maxSelections) {
        const currentTotal = getGroupSelectionCount(group.id);
        if (currentTotal >= group.maxSelections) return prev;
      }
      
      if (newQty === 0) {
        next.delete(item.id);
      } else {
        next.set(item.id, newQty);
      }
      return next;
    });
  };

  const complementsTotal = Array.from(selections.entries()).reduce((sum, [itemId, qty]) => {
    const item = groups.flatMap((g) => g.items).find((i) => i.id === itemId);
    return sum + (item?.price || 0) * qty;
  }, 0);

  const canConfirm = groups.every((group) => {
    if (!group.isRequired) return true;
    const count = getGroupSelectionCount(group.id);
    return count >= group.minSelections;
  });

  const handleConfirm = () => {
    onConfirm(selections);
    setSelections(new Map());
    onClose();
  };

  const handleClose = () => {
    setSelections(new Map());
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary" />
            Adicionais - {productName}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-4 pb-4">
            {groups.map((group) => {
              const selectionCount = getGroupSelectionCount(group.id);
              
              return (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-sm">{group.name}</h4>
                    {group.isRequired && (
                      <Badge variant="destructive" className="text-[10px] px-1.5">
                        Obrigatório
                      </Badge>
                    )}
                    {group.maxSelections && (
                      <Badge variant="outline" className="text-[10px] px-1.5">
                        {selectionCount}/{group.maxSelections}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const qty = selections.get(item.id) || 0;
                      const isSelected = qty > 0;

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-xl transition-all border",
                            isSelected
                              ? "bg-muted/50 border-primary/50"
                              : "bg-card border-border hover:border-muted-foreground/30"
                          )}
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {item.image_url ? (
                              <img 
                                src={item.image_url} 
                                alt={item.name}
                                className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-lg flex-shrink-0">
                                ➕
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="font-medium text-[15px] text-foreground block truncate">{item.name}</span>
                              {item.price > 0 && (
                                <span className="text-sm font-normal text-muted-foreground">
                                  +{formatCurrency(item.price)}
                                </span>
                              )}
                            </div>
                          </div>

                          {isSelected ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (group.selectionType === "single") {
                                    toggleSingleSelection(item, group);
                                  } else {
                                    updateMultipleSelection(item, group, -1);
                                  }
                                }}
                                className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="w-8 text-center font-semibold text-sm">{qty}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (group.selectionType === "multiple") {
                                    updateMultipleSelection(item, group, 1);
                                  }
                                }}
                                className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center",
                                  group.selectionType === "single"
                                    ? "bg-muted text-muted-foreground cursor-not-allowed"
                                    : "bg-primary text-primary-foreground"
                                )}
                                disabled={group.selectionType === "single"}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (group.selectionType === "single") {
                                  toggleSingleSelection(item, group);
                                } else {
                                  updateMultipleSelection(item, group, 1);
                                }
                              }}
                              className="w-8 h-8 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center hover:border-primary/50"
                            >
                              <Plus className="w-4 h-4 text-muted-foreground" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        {/* Total preview */}
        <div className="flex-shrink-0 pt-3 border-t space-y-1">
          <div className="flex justify-between text-sm">
            <span>Produto</span>
            <span>{formatCurrency(productPrice)}</span>
          </div>
          {complementsTotal > 0 && (
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Adicionais</span>
              <span>+{formatCurrency(complementsTotal)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg pt-1">
            <span>Total</span>
            <span className="text-primary">
              {formatCurrency(productPrice + complementsTotal)}
            </span>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!canConfirm} className="gap-2">
            <Plus className="w-4 h-4" />
            Adicionar ao Pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
