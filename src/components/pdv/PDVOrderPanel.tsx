import { 
  ShoppingCart, Trash2, Plus, Minus, X, MessageSquare,
  Tag, Gift, CreditCard, Users, Printer, History
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";

export interface PDVOrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  variationName?: string;
  complements?: { name: string; quantity: number; price: number }[];
}

interface PDVOrderPanelProps {
  items: PDVOrderItem[];
  customerName: string;
  onCustomerNameChange: (name: string) => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onUpdateNotes: (itemId: string, notes: string) => void;
  onClearOrder: () => void;
  subtotal: number;
  discount: number;
  discountLabel?: string;
  loyaltyDiscount: number;
  loyaltyLabel?: string;
  total: number;
  onFinishOrder: () => void;
  onOpenDiscount?: () => void;
  onOpenLoyalty?: () => void;
  onViewHistory?: () => void;
  isProcessing?: boolean;
}

export function PDVOrderPanel({
  items,
  customerName,
  onCustomerNameChange,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateNotes,
  onClearOrder,
  subtotal,
  discount,
  discountLabel,
  loyaltyDiscount,
  loyaltyLabel,
  total,
  onFinishOrder,
  onOpenDiscount,
  onOpenLoyalty,
  onViewHistory,
  isProcessing,
}: PDVOrderPanelProps) {
  const hasItems = items.length > 0;
  const hasDiscounts = discount > 0 || loyaltyDiscount > 0;

  return (
    <div className="w-80 flex-shrink-0 flex flex-col bg-card border rounded-lg">
      {/* Header */}
      <div className="p-3 border-b">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            <span className="font-semibold">Pedido Atual</span>
          </div>
          <div className="flex items-center gap-1">
            {onViewHistory && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onViewHistory}>
                    <History className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Histórico de Pedidos</TooltipContent>
              </Tooltip>
            )}
            {hasItems && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClearOrder}>
                    <Trash2 className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Limpar Pedido (F8)</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
        
        <Input
          placeholder="Nome do cliente"
          value={customerName}
          onChange={(e) => onCustomerNameChange(e.target.value)}
          className="h-8 text-sm bg-muted/50 border-0"
        />
      </div>

      {/* Items list */}
      <ScrollArea className="flex-1">
        {!hasItems ? (
          <div className="flex flex-col items-center justify-center h-40 text-muted-foreground p-4">
            <ShoppingCart className="w-10 h-10 mb-3 opacity-20" />
            <p className="text-sm font-medium">Carrinho vazio</p>
            <p className="text-xs text-center mt-1">
              Clique nos produtos para adicionar
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-2 bg-muted/30 rounded-lg space-y-2"
              >
                {/* Item header */}
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm leading-tight">
                      {item.name}
                      {item.variationName && (
                        <span className="text-muted-foreground font-normal">
                          {" "}({item.variationName})
                        </span>
                      )}
                    </p>
                    
                    {/* Complements */}
                    {item.complements && item.complements.length > 0 && (
                      <div className="mt-1 space-y-0.5">
                        {item.complements.map((c, idx) => (
                          <p key={idx} className="text-[10px] text-muted-foreground">
                            + {c.quantity}x {c.name} ({formatCurrency(c.price)})
                          </p>
                        ))}
                      </div>
                    )}
                    
                    <p className="text-xs font-semibold text-primary mt-1">
                      {formatCurrency(item.totalPrice)}
                    </p>
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => onUpdateQuantity(item.id, -1)}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="w-6 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => onUpdateQuantity(item.id, 1)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => onRemoveItem(item.id)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>

                {/* Notes input */}
                <div className="flex items-start gap-2">
                  <MessageSquare className="w-3 h-3 text-muted-foreground mt-1.5 flex-shrink-0" />
                  <Input
                    placeholder="Observação..."
                    value={item.notes || ""}
                    onChange={(e) => onUpdateNotes(item.id, e.target.value)}
                    className="h-6 text-xs bg-background"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Quick actions */}
      {hasItems && (onOpenDiscount || onOpenLoyalty) && (
        <div className="px-3 py-2 border-t flex gap-2">
          {onOpenDiscount && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 h-8 text-xs gap-1.5"
              onClick={onOpenDiscount}
            >
              <Tag className="w-3.5 h-3.5" />
              Desconto
            </Button>
          )}
          {onOpenLoyalty && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 h-8 text-xs gap-1.5"
              onClick={onOpenLoyalty}
            >
              <Gift className="w-3.5 h-3.5" />
              Fidelidade
            </Button>
          )}
        </div>
      )}

      {/* Totals */}
      <div className="p-3 border-t space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        
        {discount > 0 && (
          <div className="flex justify-between text-sm text-emerald-600">
            <span className="flex items-center gap-1">
              <Tag className="w-3 h-3" />
              {discountLabel || "Desconto"}
            </span>
            <span>-{formatCurrency(discount)}</span>
          </div>
        )}
        
        {loyaltyDiscount > 0 && (
          <div className="flex justify-between text-sm text-amber-600">
            <span className="flex items-center gap-1">
              <Gift className="w-3 h-3" />
              {loyaltyLabel || "Fidelidade"}
            </span>
            <span>-{formatCurrency(loyaltyDiscount)}</span>
          </div>
        )}
        
        <Separator />
        
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span className="text-primary">{formatCurrency(total)}</span>
        </div>
      </div>

      {/* Action button */}
      <div className="p-3 pt-0">
        <Button
          className="w-full h-12 text-base font-semibold gap-2"
          size="lg"
          disabled={!hasItems || isProcessing}
          onClick={onFinishOrder}
        >
          <CreditCard className="w-5 h-5" />
          {isProcessing ? "Processando..." : "Finalizar Pedido"}
          <kbd className="hidden sm:inline-flex kbd-hint ml-auto text-xs opacity-70">F12</kbd>
        </Button>
      </div>
    </div>
  );
}
