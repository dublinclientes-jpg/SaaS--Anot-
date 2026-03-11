import { Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/shared/lib/formatters";
import type { OptionItem, OptionGroup } from "@/hooks/usePDVData";

interface PDVComplementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedProduct: OptionItem | null;
  selectedComplements: Map<string, number>;
  complementsTotal: number;
  getSecondaryGroups: (categoryId: string) => OptionGroup[];
  getGroupItems: (groupId: string) => OptionItem[];
  getItemPrice: (item: OptionItem) => number;
  toggleComplement: (item: OptionItem, group: OptionGroup) => void;
  addComplementQuantity: (item: OptionItem, group: OptionGroup, delta: number) => void;
  onConfirm: () => void;
}

export function PDVComplementsModal({
  isOpen,
  onClose,
  selectedProduct,
  selectedComplements,
  complementsTotal,
  getSecondaryGroups,
  getGroupItems,
  getItemPrice,
  toggleComplement,
  addComplementQuantity,
  onConfirm,
}: PDVComplementsModalProps) {
  const productPrice = selectedProduct ? getItemPrice(selectedProduct) : 0;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionais - {selectedProduct?.name}</DialogTitle>
        </DialogHeader>
        
        {selectedProduct && (
          <div className="space-y-4">
            {getSecondaryGroups(selectedProduct.category_id || "").map(group => (
              <div key={group.id}>
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-medium text-sm">{group.name}</h4>
                  {group.is_required && (
                    <Badge variant="destructive" className="text-[10px]">Obrigatório</Badge>
                  )}
                  {group.max_selections && (
                    <Badge variant="outline" className="text-[10px]">
                      Máx: {group.max_selections}
                    </Badge>
                  )}
                </div>
                
                <div className="space-y-1.5">
                  {getGroupItems(group.id).map(item => {
                    const qty = selectedComplements.get(item.id) || 0;
                    const price = getItemPrice(item);
                    const isSelected = qty > 0;
                    
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all border ${
                          isSelected ? 'bg-muted/50 border-primary/50' : 'bg-card border-border hover:border-muted-foreground/30'
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-lg flex-shrink-0">
                            ➕
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-[15px] text-foreground block truncate">{item.name}</span>
                            {price > 0 && (
                              <span className="text-sm font-normal text-muted-foreground">
                                +{formatCurrency(price)}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {isSelected ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (group.selection_type === "single") {
                                  toggleComplement(item, group);
                                } else {
                                  addComplementQuantity(item, group, -1);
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
                                if (group.selection_type === "multiple") {
                                  addComplementQuantity(item, group, 1);
                                }
                              }}
                              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                group.selection_type === "single" 
                                  ? "bg-muted text-muted-foreground cursor-not-allowed" 
                                  : "bg-primary text-primary-foreground"
                              }`}
                              disabled={group.selection_type === "single"}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleComplement(item, group);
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
            ))}
            
            {/* Total preview */}
            <div className="pt-4 border-t">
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
              <div className="flex justify-between font-bold text-lg mt-2">
                <span>Total</span>
                <span className="text-primary">
                  {formatCurrency(productPrice + complementsTotal)}
                </span>
              </div>
            </div>
          </div>
        )}
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} className="gap-2">
            <Plus className="w-4 h-4" />
            Adicionar ao Pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
