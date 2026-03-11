import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ReviewsSection } from "./ReviewsSection";

interface ReviewsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  storeName: string;
}

export default function ReviewsModal({ open, onOpenChange, storeId, storeName }: ReviewsModalProps) {
  const isMobile = useIsMobile();
  const onClose = () => onOpenChange(false);

  if (isMobile) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-lg bg-card rounded-t-3xl shadow-xl max-h-[85vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>
              <div className="flex items-center justify-between px-5 pb-2">
                <h2 className="text-base font-bold text-foreground">Avaliações</h2>
                <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="px-5 pb-8 overflow-y-auto max-h-[calc(85vh-80px)]">
                <ReviewsSection storeId={storeId} storeName={storeName} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-5">
        <h2 className="text-base font-bold text-foreground mb-3">Avaliações</h2>
        <ReviewsSection storeId={storeId} storeName={storeName} />
      </DialogContent>
    </Dialog>
  );
}
