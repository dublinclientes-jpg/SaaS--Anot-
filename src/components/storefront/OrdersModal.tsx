import { useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingBag } from "lucide-react";
import OrderHistoryContent from "@/components/storefront/OrderHistoryContent";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";

interface OrdersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  storeName?: string;
}

export default function OrdersModal({ open, onOpenChange, storeId, storeName }: OrdersModalProps) {
  const isMobile = useIsMobile();
  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  useModalBackHandler(open, handleClose);

  if (isMobile) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            style={{ touchAction: "none" }}
            onTouchMove={(e) => e.preventDefault()}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed inset-0 bg-white flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  <h2 className="font-semibold text-base">Meus Pedidos</h2>
                </div>
                <button
                  onClick={() => onOpenChange(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-safe">
                <OrderHistoryContent storeId={storeId} storeName={storeName} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[75vh] overflow-y-auto p-5">
        <div className="flex items-center gap-2.5 mb-3">
          <ShoppingBag className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-base">Meus Pedidos</h2>
        </div>
        <OrderHistoryContent storeId={storeId} storeName={storeName} />
      </DialogContent>
    </Dialog>
  );
}
