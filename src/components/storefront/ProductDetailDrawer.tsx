// Product Detail Drawer - Responsive: Dialog on Desktop, Sheet on Mobile
import { useState, useEffect } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCart } from "@/contexts/CartContext";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import DynamicUpsellModal from "./DynamicUpsellModal";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promotional_price: number | null;
  image_url: string | null;
  category_id?: string | null;
}

interface Props {
  product: Product;
  categoryName: string;
  storeId: string;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToCategory?: (categoryId: string) => void;
}

export default function ProductDetailDrawer({
  product,
  categoryName,
  storeId,
  isOpen,
  onClose,
  onNavigateToCategory,
}: Props) {
  const { slug } = useParams<{ slug: string }>();
  const isMobile = useIsMobile();
  const [quantity, setQuantity] = useState(1);
  const [showUpsell, setShowUpsell] = useState(false);
  const { addToCart, openCartDrawer } = useCart();

  // Reset state when product changes
  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setShowUpsell(false);
    }
  }, [isOpen, product.id]);

  const basePrice = product.promotional_price ?? product.price;
  const totalPrice = basePrice * quantity;

  const handleAddToCart = async () => {
    // Use product.id as the cart item ID for proper deduplication
    const success = await addToCart({
      id: product.id,
      product_id: product.id,
      name: product.name,
      price: basePrice,
      quantity: quantity,
      category: categoryName,
      description: product.description || undefined,
      image_url: product.image_url || undefined,
    });

    if (!success) return;

    toast.success("Adicionado ao carrinho!");
    
    // Check if upsell modals exist for this category
    if (product.category_id && storeId) {
      const { data: upsellModals } = await import("@/integrations/supabase/client").then(m => 
        m.supabase
          .from("upsell_modals")
          .select("id")
          .eq("store_id", storeId)
          .eq("trigger_category_id", product.category_id)
          .eq("is_active", true)
          .limit(1)
      );
      
      if (upsellModals && upsellModals.length > 0) {
        setShowUpsell(true);
      } else {
        onClose();
        openCartDrawer();
      }
    } else {
      onClose();
      openCartDrawer();
    }
  };

  const handleUpsellClose = () => {
    setShowUpsell(false);
    onClose();
    openCartDrawer();
  };

  // Shared content between mobile and desktop
  const productImage = product.image_url ? (
    <img
      src={product.image_url}
      alt={product.name}
      className="w-full h-56 md:h-72 object-cover"
    />
  ) : (
    <div className="w-full h-56 md:h-72 bg-muted flex items-center justify-center">
      <span className="text-6xl">🍽️</span>
    </div>
  );

  const productInfo = (
    <div className="flex-1 px-6 py-4 overflow-y-auto">
      <h2 className="text-2xl font-bold text-foreground mb-2">{product.name}</h2>
      {product.description && (
        <p className="text-muted-foreground">{product.description}</p>
      )}
      {product.promotional_price && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-sm text-muted-foreground line-through">
            {formatCurrency(product.price)}
          </span>
          <span className="text-lg font-bold text-primary">
            {formatCurrency(product.promotional_price)}
          </span>
        </div>
      )}
    </div>
  );

  const productFooter = (
    <div className="border-t border-border p-6 pb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="text-lg font-semibold w-8 text-center">
            {quantity}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => setQuantity(quantity + 1)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <span className="text-xl font-bold text-primary">
          {formatCurrency(totalPrice)}
        </span>
      </div>
      <Button
        className="w-full h-14 text-lg font-bold rounded-full"
        onClick={handleAddToCart}
      >
        Adicionar
      </Button>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <SheetContent side="bottom" className="h-[90vh] rounded-t-3xl p-0 font-storefront">
            <div className="flex flex-col h-full">
              <div className="relative">{productImage}</div>
              <SheetHeader className="sr-only">
                <SheetTitle>{product.name}</SheetTitle>
              </SheetHeader>
              {productInfo}
              {productFooter}
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <DialogContent className="max-w-lg p-0 overflow-hidden font-storefront gap-0">
            <DialogHeader className="sr-only">
              <DialogTitle>{product.name}</DialogTitle>
            </DialogHeader>
            <div className="relative">{productImage}</div>
            {productInfo}
            {productFooter}
          </DialogContent>
        </Dialog>
      )}

      {/* Upsell Modal */}
      {showUpsell && product.category_id && storeId && (
        <DynamicUpsellModal
          storeId={storeId}
          triggerCategoryId={product.category_id}
          onClose={handleUpsellClose}
          onNavigateToCategory={onNavigateToCategory}
          onGoToCart={openCartDrawer}
        />
      )}
    </>
  );
}
