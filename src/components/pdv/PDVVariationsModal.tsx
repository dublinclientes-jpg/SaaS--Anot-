import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/shared/lib/formatters";
import type { OptionItem, ProductVariation } from "@/hooks/usePDVData";

interface PDVVariationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: OptionItem | null;
  onSelectVariation: (product: OptionItem, variation: ProductVariation) => void;
}

export function PDVVariationsModal({
  isOpen,
  onClose,
  product,
  onSelectVariation,
}: PDVVariationsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            Selecione a Variação
          </DialogTitle>
        </DialogHeader>
        
        {product && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              {product.image_url && (
                <img 
                  src={product.image_url} 
                  alt={product.name}
                  className="w-12 h-12 rounded-lg object-cover"
                />
              )}
              <div>
                <p className="font-semibold">{product.name}</p>
                {product.description && (
                  <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                )}
              </div>
            </div>
            
            <div className="grid gap-2">
              {product.variations?.map((variation) => (
                <button
                  key={variation.name}
                  onClick={() => onSelectVariation(product, variation)}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-colors text-left"
                >
                  <span className="font-medium">{variation.name}</span>
                  <span className="text-primary font-semibold">{formatCurrency(variation.price)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
