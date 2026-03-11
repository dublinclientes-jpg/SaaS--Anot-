import { ShoppingBag, PlusCircle, ChevronRight, MapPin, Mail } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { formatCurrency } from "@/shared/lib/formatters";
import { Button } from "@/components/ui/button";
import CartItem from "@/components/cart/CartItem";

export default function DesktopCartSidebar() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, totalItems, totalPrice } = useCart();
  const { isOpen } = useStoreStatus();

  const hasItems = cart.length > 0;

  return (
    <aside
      className="w-[280px] flex-shrink-0 sticky top-[80px] flex flex-col bg-card rounded-xl border border-border/40 shadow-sm overflow-hidden"
      style={{ height: hasItems ? 'calc(100vh - 96px)' : 'auto' }}
    >
      {/* Delivery calculator */}
      <button className="flex items-center gap-3 px-4 py-3.5 border-b border-border/30 text-sm text-foreground hover:bg-muted/30 transition-colors w-full text-left">
        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
          <MapPin className="w-4 h-4 text-muted-foreground" />
        </div>
        <span className="flex-1 font-medium text-sm">Calcular taxa e tempo de entrega</span>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      </button>

      {/* Cart Content */}
      {hasItems ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.map((item) => (
            <CartItem
              key={item.id}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemove={removeFromCart}
            />
          ))}
          <button
            onClick={() => navigate(`/cardapio/${slug}`)}
            className="w-full py-2 border border-dashed border-border rounded-lg text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1 text-xs"
          >
            <PlusCircle className="w-3 h-3" />
            Adicionar mais itens
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-10 px-6">
          <ShoppingBag className="w-16 h-16 text-muted-foreground/25 mb-2" strokeWidth={1} />
          <p className="text-sm font-medium text-muted-foreground">Sacola vazia</p>
        </div>
      )}

      {/* Coupon link */}
      <div className="border-t border-border/30 px-4 py-3">
        <button className="flex items-center gap-3 text-left w-full hover:opacity-80 transition-opacity">
          <Mail className="w-5 h-5 text-muted-foreground flex-shrink-0" strokeWidth={1.5} />
          <div className="flex-1">
            <span className="font-semibold text-sm text-foreground block">Tem um cupom?</span>
            <span className="text-xs text-muted-foreground">Clique e insira o código</span>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        </button>
      </div>

      {/* Footer */}
      <div className="p-4 space-y-3">
        {hasItems && (
          <>
            <div className="flex items-center justify-between text-sm border-t border-border/30 pt-3">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-semibold text-foreground">{formatCurrency(totalPrice)}</span>
            </div>
            <Button
              onClick={() => navigate(`/cardapio/${slug}/carrinho`)}
              className="w-full h-11 text-sm font-semibold rounded-full"
              disabled={!isOpen}
            >
              Continuar
            </Button>
          </>
        )}
        {!isOpen && (
          <button
            className="w-full h-11 rounded-full bg-destructive text-destructive-foreground text-sm font-semibold cursor-default"
            disabled
          >
            Estabelecimento fechado
          </button>
        )}
      </div>
    </aside>
  );
}
