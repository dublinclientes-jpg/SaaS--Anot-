import { ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import CartDrawer from "./CartDrawer";

interface CartFloatingButtonProps {
  totalItems: number;
  storeSlug: string;
}

export default function CartFloatingButton({ totalItems, storeSlug }: CartFloatingButtonProps) {
  const { totalPrice, isCartDrawerOpen, openCartDrawer, closeCartDrawer } = useCart();
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isMobile) {
      e.preventDefault();
      openCartDrawer();
    } else {
      navigate(`/cardapio/${storeSlug}/carrinho`);
    }
  };

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="fixed right-4 z-40"
          style={{ bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            onClick={handleClick}
            aria-label={`Carrinho com ${totalItems} ${totalItems === 1 ? 'item' : 'itens'}`}
            className="relative flex items-center gap-2 bg-primary shadow-lg hover:shadow-xl transition-shadow rounded-full px-4 h-12"
          >
            <ShoppingBag className="w-5 h-5 text-primary-foreground" strokeWidth={2} />
            
            {totalItems > 0 && (
              <span className="text-sm font-bold text-primary-foreground">
                {formatPrice(totalPrice)}
              </span>
            )}

            {/* Badge with count */}
            {totalItems > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] flex items-center justify-center bg-card text-primary text-[11px] font-bold rounded-full shadow-md border-2 border-primary"
              >
                {totalItems > 99 ? "99+" : totalItems}
              </motion.span>
            )}
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Cart Drawer - Mobile only, controlled by context */}
      <CartDrawer isOpen={isCartDrawerOpen} onClose={closeCartDrawer} />
    </>
  );
}
