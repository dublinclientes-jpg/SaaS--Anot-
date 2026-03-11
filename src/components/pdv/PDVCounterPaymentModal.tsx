import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/shared/lib/formatters";
import { PDVLoyaltyRedemption, type AppliedReward } from "./PDVLoyaltyRedemption";
import { PDVManualDiscount, type ManualDiscount } from "./PDVManualDiscount";
import { PDVPaymentSection, type SplitPayment } from "./PDVPaymentSection";
import type { CartItem } from "@/hooks/usePDVCart";
import { getItemPrice, type PaymentMethod } from "@/hooks/usePDVData";

interface PDVCounterPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  customerName: string;
  cart: CartItem[];
  cartTotal: number;
  finalTotal: number;
  manualDiscount: ManualDiscount | null;
  manualDiscountAmount: number;
  loyaltyDiscount: number;
  appliedReward: AppliedReward | null;
  cpfForPoints: string;
  splitPayments: SplitPayment[];
  paymentMethods: PaymentMethod[];
  isSaving: boolean;
  onManualDiscountChange: (discount: ManualDiscount | null) => void;
  onAppliedRewardChange: (reward: AppliedReward | null) => void;
  onCpfForPointsChange: (cpf: string) => void;
  onSplitPaymentsChange: (payments: SplitPayment[]) => void;
  onConfirm: () => void;
  getCartItemTotal: (item: CartItem) => number;
}

export function PDVCounterPaymentModal({
  isOpen,
  onClose,
  storeId,
  customerName,
  cart,
  cartTotal,
  finalTotal,
  manualDiscount,
  manualDiscountAmount,
  loyaltyDiscount,
  appliedReward,
  cpfForPoints,
  splitPayments,
  paymentMethods,
  isSaving,
  onManualDiscountChange,
  onAppliedRewardChange,
  onCpfForPointsChange,
  onSplitPaymentsChange,
  onConfirm,
  getCartItemTotal,
}: PDVCounterPaymentModalProps) {
  const totalPaid = splitPayments.reduce((sum, p) => sum + p.amount, 0);
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pagamento - Balcão</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label>Cliente</Label>
            <p className="text-sm text-muted-foreground">
              {customerName}
            </p>
          </div>
          
          <div>
            <Label>Itens</Label>
            <div className="mt-1 text-sm space-y-1 max-h-32 overflow-y-auto">
              {cart.map(cartItem => (
                <div key={cartItem.id}>
                  <div className="flex justify-between">
                    <span>
                      {cartItem.quantity}x {cartItem.item.name}
                      {cartItem.selectedVariation && ` (${cartItem.selectedVariation.name})`}
                    </span>
                    <span>{formatCurrency(getCartItemTotal(cartItem))}</span>
                  </div>
                  {cartItem.complements.length > 0 && (
                    <div className="pl-4 text-xs text-muted-foreground">
                      {cartItem.complements.map(c => (
                        <div key={c.item.id}>+ {c.quantity}x {c.item.name}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {/* Loyalty Redemption */}
          <PDVLoyaltyRedemption
            storeId={storeId}
            subtotal={cartTotal}
            onRewardApplied={onAppliedRewardChange}
            appliedReward={appliedReward}
            onCpfForPoints={onCpfForPointsChange}
            cpfForPoints={cpfForPoints}
          />
          
          {/* Manual Discount */}
          <PDVManualDiscount
            subtotal={cartTotal - loyaltyDiscount}
            discount={manualDiscount}
            onDiscountChange={onManualDiscountChange}
          />
          
          <div className="pt-2 border-t space-y-1">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>
            {manualDiscount && (
              <div className="flex justify-between text-sm text-emerald-600">
                <span>Desconto Manual</span>
                <span>-{formatCurrency(manualDiscountAmount)}</span>
              </div>
            )}
            {appliedReward && (
              <div className="flex justify-between text-sm text-amber-600">
                <span>Desconto Fidelidade</span>
                <span>-{formatCurrency(loyaltyDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(finalTotal)}</span>
            </div>
          </div>
          
          {/* Payment Section with Split & Change */}
          <PDVPaymentSection
            paymentMethods={paymentMethods}
            totalAmount={finalTotal}
            payments={splitPayments}
            onPaymentsChange={onSplitPaymentsChange}
          />
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button 
            onClick={onConfirm} 
            disabled={isSaving || totalPaid < finalTotal}
          >
            {isSaving ? "Salvando..." : "Confirmar Pedido"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
