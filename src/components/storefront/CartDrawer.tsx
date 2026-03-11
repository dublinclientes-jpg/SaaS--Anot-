import { useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, PlusCircle, ShoppingBag } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { formatCurrency } from "@/shared/lib/formatters";
import { Button } from "@/components/ui/button";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";
import CartItem from "@/components/cart/CartItem";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const stableOnClose = useCallback(() => onClose(), [onClose]);
  useModalBackHandler(isOpen, stableOnClose);
  const {
    cart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
  } = useCart();

  const handleCheckout = () => {
    onClose();
    navigate(`/cardapio/${slug}/carrinho`);
  };

  const handleAddMoreItems = () => {
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/50"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 350 }}
            className="fixed inset-y-0 right-0 z-[61] w-full max-w-sm bg-muted shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Seu Pedido</h2>
                <span className="text-sm text-muted-foreground">
                  ({totalItems} {totalItems === 1 ? 'item' : 'itens'})
                </span>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                    <ShoppingBag className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    Seu carrinho está vazio
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Adicione itens do cardápio para começar
                  </p>
                  <Button onClick={handleAddMoreItems} variant="outline">
                    Ver Cardápio
                  </Button>
                </div>
              ) : (
                <div className="p-4 space-y-3">
                  <AnimatePresence mode="popLayout">
                    {cart.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <CartItem
                          item={item}
                          onUpdateQuantity={updateQuantity}
                          onRemove={removeFromCart}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  <button
                    onClick={handleAddMoreItems}
                    className="w-full py-3 border-2 border-dashed border-border rounded-xl text-muted-foreground hover:text-foreground hover:border-muted-foreground/50 transition-colors flex items-center justify-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span className="text-sm">Adicionar mais itens</span>
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t border-border p-4 space-y-3 bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Subtotal</span>
                  <span className="font-semibold text-foreground">{formatCurrency(totalPrice)}</span>
                </div>
                
                <Button
                  onClick={handleCheckout}
                  className="w-full h-12 text-base font-semibold"
                >
                  Finalizar Pedido
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
