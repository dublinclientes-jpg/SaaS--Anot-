import { Plus, Minus, ShoppingCart, Trash2, CreditCard, Printer, X, MessageSquare, Gift, Tag, Maximize } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCurrency } from "@/shared/lib/formatters";
import { Table, getItemPrice } from "@/hooks/usePDVData";
import { CartItem } from "@/hooks/usePDVCart";
import { PDVTableHistory } from "./PDVTableHistory";
import { AppliedReward } from "./PDVLoyaltyRedemption";
import { ManualDiscount } from "./PDVManualDiscount";

interface PDVCartPanelProps {
  storeId: string;
  selectedTable: Table | null;
  isCounter: boolean;
  customerName: string;
  onCustomerNameChange: (name: string) => void;
  cart: CartItem[];
  getCartItemTotal: (item: CartItem) => number;
  updateQuantity: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  updateItemNotes: (itemId: string, notes: string) => void;
  clearCart: () => void;
  manualDiscount: ManualDiscount | null;
  manualDiscountAmount: number;
  appliedReward: AppliedReward | null;
  loyaltyDiscount: number;
  finalTotal: number;
  onOpenPayment: () => void;
  // Fullscreen controls
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fullscreenSupported?: boolean;
}

export function PDVCartPanel({
  storeId,
  selectedTable,
  isCounter,
  customerName,
  onCustomerNameChange,
  cart,
  getCartItemTotal,
  updateQuantity,
  removeFromCart,
  updateItemNotes,
  clearCart,
  manualDiscount,
  manualDiscountAmount,
  appliedReward,
  loyaltyDiscount,
  finalTotal,
  onOpenPayment,
  isFullscreen,
  onToggleFullscreen,
  fullscreenSupported,
}: PDVCartPanelProps) {
  return (
    <div className="w-64 flex-shrink-0 flex flex-col bg-card border rounded-lg">
      {/* Cart Header - Compact */}
      <div className="p-2.5 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShoppingCart className="w-4 h-4 text-primary" />
            <span className="font-medium text-xs">
              {selectedTable ? `Mesa ${selectedTable.number}` : isCounter ? "Balcão" : "Selecione"}
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            {!isFullscreen && fullscreenSupported && onToggleFullscreen && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggleFullscreen}
                    className="h-6 w-6"
                  >
                    <Maximize className="w-3 h-3 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Modo Tela Cheia (F11)
                </TooltipContent>
              </Tooltip>
            )}
            {selectedTable && (
              <PDVTableHistory
                storeId={storeId}
                tableId={selectedTable.id}
                tableNumber={selectedTable.number}
              />
            )}
            {cart.length > 0 && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={clearCart}>
                <Trash2 className="w-3 h-3 text-muted-foreground" />
              </Button>
            )}
          </div>
        </div>
        
        {(selectedTable || isCounter) && (
          <Input
            placeholder="Nome do cliente"
            value={customerName}
            onChange={e => onCustomerNameChange(e.target.value)}
            className="mt-1.5 h-7 text-xs"
          />
        )}
      </div>

      {/* Cart Items - Compact */}
      <ScrollArea className="flex-1 p-2">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-muted-foreground">
            <ShoppingCart className="w-6 h-6 mb-1 opacity-30" />
            <p className="text-xs">Carrinho vazio</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {cart.map(cartItem => {
              const itemTotal = getCartItemTotal(cartItem);
              return (
                <div key={cartItem.id} className="p-1.5 bg-muted/30 rounded-md space-y-1">
                  <div className="flex items-start gap-1.5">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[11px] truncate leading-tight">
                        {cartItem.item.name}
                        {cartItem.selectedVariation && (
                          <span className="text-muted-foreground font-normal"> ({cartItem.selectedVariation.name})</span>
                        )}
                      </p>
                      {cartItem.complements.length > 0 && (
                        <div className="space-y-0">
                          {cartItem.complements.map(c => (
                            <p key={c.item.id} className="text-[9px] text-muted-foreground leading-tight">
                              + {c.quantity}x {c.item.name}
                            </p>
                          ))}
                        </div>
                      )}
                      <p className="text-[10px] text-foreground/80 font-medium">
                        {formatCurrency(itemTotal)}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-0.5">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-5 w-5"
                        onClick={() => updateQuantity(cartItem.id, -1)}
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </Button>
                      <span className="w-5 text-center font-medium text-[10px]">{cartItem.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-5 w-5"
                        onClick={() => updateQuantity(cartItem.id, 1)}
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </Button>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5"
                      onClick={() => removeFromCart(cartItem.id)}
                    >
                      <X className="w-2.5 h-2.5" />
                    </Button>
                  </div>
                  
                  {/* Notes field - Compact */}
                  <Input
                    placeholder="Obs..."
                    value={cartItem.notes || ""}
                    onChange={(e) => updateItemNotes(cartItem.id, e.target.value)}
                    className="h-5 text-[10px] px-1.5"
                  />
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Cart Footer - Compact */}
      <div className="p-2 border-t space-y-1.5">
        {(manualDiscount || appliedReward) && (
          <div className="flex items-center justify-between text-[10px] text-emerald-600">
            <span className="flex items-center gap-0.5">
              <Tag className="w-2.5 h-2.5" />
              Descontos
            </span>
            <span>-{formatCurrency(manualDiscountAmount + loyaltyDiscount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-sm font-bold">
          <span>Total</span>
          <span className="text-foreground">{formatCurrency(finalTotal)}</span>
        </div>
        
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 gap-1 h-7 text-xs"
            disabled={cart.length === 0}
          >
            <Printer className="w-3 h-3" />
            Impr.
          </Button>
          <Button
            size="sm"
            className="flex-1 gap-1 h-7 text-xs"
            disabled={cart.length === 0 || (!selectedTable && !isCounter)}
            onClick={onOpenPayment}
          >
            <CreditCard className="w-3 h-3" />
            Pagar
          </Button>
        </div>
      </div>
    </div>
  );
}
