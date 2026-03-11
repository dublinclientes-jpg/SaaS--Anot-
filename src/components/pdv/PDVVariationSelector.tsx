import { Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

interface Variation {
  name: string;
  price: number;
}

interface PDVVariationSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productImage?: string | null;
  productDescription?: string | null;
  variations: Variation[];
  onSelectVariation: (variation: Variation) => void;
}

export function PDVVariationSelector({
  isOpen,
  onClose,
  productName,
  productImage,
  productDescription,
  variations,
  onSelectVariation,
}: PDVVariationSelectorProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            Selecione o Tamanho
          </DialogTitle>
        </DialogHeader>

        {/* Product info */}
        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
          {productImage ? (
            <img
              src={productImage}
              alt={productName}
              className="w-14 h-14 rounded-lg object-cover"
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
              <Tag className="w-6 h-6 text-muted-foreground/50" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{productName}</p>
            {productDescription && (
              <p className="text-xs text-muted-foreground line-clamp-2">
                {productDescription}
              </p>
            )}
          </div>
        </div>

        {/* Variations */}
        <div className="space-y-2">
          {variations.map((variation) => (
            <button
              key={variation.name}
              onClick={() => onSelectVariation(variation)}
              className={cn(
                "w-full flex items-center justify-between p-4 rounded-lg border",
                "hover:border-primary hover:bg-primary/5 transition-all text-left",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            >
              <span className="font-medium">{variation.name}</span>
              <span className="text-primary font-bold">
                {formatCurrency(variation.price)}
              </span>
            </button>
          ))}
        </div>

        <Button variant="outline" onClick={onClose} className="mt-2">
          Cancelar
        </Button>
      </DialogContent>
    </Dialog>
  );
}
