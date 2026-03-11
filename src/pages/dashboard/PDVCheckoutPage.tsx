import { useState, useEffect, useMemo } from "react";
import { useNavigate, useOutletContext, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Coffee,
  Store,
  Truck,
  Users,
  MapPin,
  User,
  CreditCard,
  Gift,
  ChefHat,
  Printer,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { validateCPF } from "@/shared/lib/validators";

import { PDVPaymentSection, SplitPayment } from "@/components/pdv/PDVPaymentSection";
import { PDVLoyaltyRedemption, AppliedReward } from "@/components/pdv/PDVLoyaltyRedemption";
import { PDVManualDiscount, ManualDiscount } from "@/components/pdv/PDVManualDiscount";
import { ComandaData, PrinterWidth } from "@/shared/lib/thermalPrinter";
import {
  printComanda,
  showPrintResultToast,
  isUSBPrintingSupported,
  isUSBPrinterConnected,
} from "@/services/PrintService";

interface PDVOutletContext {
  store: {
    id: string;
    name: string;
    slug: string;
    delivery_fee: number;
    min_order_value: number;
    printnode_api_key?: string;
    printnode_printer_id?: string;
    printer_width?: string;
    printnode_auto_print?: boolean;
    printnode_printer_name?: string;
    printnode_max_retries?: number;
    logo_url?: string;
    address?: string;
    phone?: string;
    whatsapp?: string;
    print_footer_message?: string;
  };
}

interface CartItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
  variationName?: string;
  complements: { name: string; quantity: number; price: number }[];
  productId: string;
}

interface Table {
  id: string;
  number: string;
  status: string;
}

interface DeliveryArea {
  id: string;
  name: string;
  fee: number;
  min_order_value: number;
  estimated_time: number;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon_type: string;
}

type OrderType = "counter" | "pickup" | "delivery" | "table";

const ORDER_TYPES = [
  { value: "counter" as OrderType, icon: Coffee, label: "Balcão", description: "Consumo imediato" },
  { value: "pickup" as OrderType, icon: Store, label: "Retirada", description: "Cliente retira" },
  { value: "delivery" as OrderType, icon: Truck, label: "Delivery", description: "Entrega no endereço" },
  { value: "table" as OrderType, icon: Users, label: "Mesa", description: "Consumo na mesa" },
];

export default function PDVCheckoutPage() {
  const { store } = useOutletContext<PDVOutletContext>();
  const navigate = useNavigate();
  const location = useLocation();

  // Get cart from navigation state
  const { cart: initialCart = [] } = (location.state as { cart: CartItem[] }) || {};
  const [cart] = useState<CartItem[]>(initialCart);

  // Order type
  const [orderType, setOrderType] = useState<OrderType>("counter");

  // Customer info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCpf, setCustomerCpf] = useState("");
  const [cpfTouched, setCpfTouched] = useState(false);

  // Delivery address
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [reference, setReference] = useState("");
  const [deliveryAreaId, setDeliveryAreaId] = useState("");

  // Table selection
  const [selectedTableId, setSelectedTableId] = useState("");

  // Data from database
  const [tables, setTables] = useState<Table[]>([]);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  // Discounts & Loyalty
  const [manualDiscount, setManualDiscount] = useState<ManualDiscount | null>(null);
  const [appliedReward, setAppliedReward] = useState<AppliedReward | null>(null);
  const [cpfForPoints, setCpfForPoints] = useState("");

  // Payments
  const [splitPayments, setSplitPayments] = useState<SplitPayment[]>([]);

  // Processing
  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load store data
  useEffect(() => {
    if (!store?.id) return;

    const loadData = async () => {
      setLoading(true);
      try {
        const [tablesRes, areasRes, paymentsRes] = await Promise.all([
          supabase
            .from("tables")
            .select("id, number, status")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .order("number"),
          supabase
            .from("delivery_areas")
            .select("id, name, fee, min_order_value, estimated_time")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .order("display_order"),
          supabase
            .from("payment_methods")
            .select("id, name, icon_type")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .order("display_order"),
        ]);

        setTables(tablesRes.data || []);
        setDeliveryAreas(areasRes.data || []);
        setPaymentMethods(paymentsRes.data || []);
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [store?.id]);

  // Redirect if cart is empty
  useEffect(() => {
    if (!loading && cart.length === 0) {
      toast.error("Carrinho vazio");
      navigate("/dashboard/pdv");
    }
  }, [loading, cart.length, navigate]);

  // Calculations
  const subtotal = useMemo(() => 
    cart.reduce((sum, item) => {
      const complementsTotal = item.complements.reduce((s, c) => s + c.price * c.quantity, 0);
      return sum + (item.unitPrice + complementsTotal) * item.quantity;
    }, 0), 
    [cart]
  );

  const selectedArea = deliveryAreas.find(a => a.id === deliveryAreaId);
  const deliveryFee = orderType === "delivery" ? (selectedArea?.fee || store?.delivery_fee || 0) : 0;

  const manualDiscountAmount = manualDiscount?.discountAmount || 0;
  const loyaltyDiscount = appliedReward?.discountAmount || 0;
  const total = Math.max(0, subtotal + deliveryFee - manualDiscountAmount - loyaltyDiscount);

  const totalPaid = splitPayments.reduce((sum, p) => sum + p.amount, 0);

  // Phone formatting
  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, "").slice(0, 11);
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  };

  // CPF formatting and validation
  const formatCPF = (value: string) => {
    const numbers = value.replace(/\D/g, "").slice(0, 11);
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
    if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9)}`;
  };

  const cpfRaw = customerCpf.replace(/\D/g, "");
  const isCpfValid = cpfRaw.length === 0 || validateCPF(cpfRaw);
  const showCpfError = cpfTouched && cpfRaw.length > 0 && !isCpfValid;

  // Validation
  const isFormValid = useMemo(() => {
    // Basic validation
    if (orderType === "delivery") {
      if (!customerName.trim() || customerPhone.replace(/\D/g, "").length < 10) return false;
      if (!street.trim() || !number.trim()) return false;
    }
    if (orderType === "table" && !selectedTableId) return false;
    if (!isCpfValid) return false;
    
    // Payment validation for counter/pickup
    if ((orderType === "counter" || orderType === "pickup") && totalPaid < total) return false;
    
    return true;
  }, [orderType, customerName, customerPhone, street, number, selectedTableId, isCpfValid, totalPaid, total]);

  // Handle order submission
  const handleSubmit = async () => {
    if (!isFormValid) {
      if (orderType === "delivery" && (!customerName.trim() || customerPhone.replace(/\D/g, "").length < 10)) {
        toast.error("Preencha nome e telefone para delivery");
        return;
      }
      if (orderType === "delivery" && (!street.trim() || !number.trim())) {
        toast.error("Preencha o endereço de entrega");
        return;
      }
      if (orderType === "table" && !selectedTableId) {
        toast.error("Selecione uma mesa");
        return;
      }
      if ((orderType === "counter" || orderType === "pickup") && totalPaid < total) {
        toast.error("Pagamento incompleto");
        return;
      }
      return;
    }

    setIsProcessing(true);

    try {
      const selectedTable = tables.find(t => t.id === selectedTableId);
      
      const paymentMethodStr = splitPayments.length > 0
        ? splitPayments.length === 1
          ? splitPayments[0].methodName
          : splitPayments.map(p => `${p.methodName}: ${formatCurrency(p.amount)}`).join(" | ")
        : null;

      const finalCustomerName = customerName.trim() || 
        (selectedTable ? `Mesa ${selectedTable.number}` : "Balcão");

      const orderData = {
        store_id: store.id,
        customer_name: finalCustomerName,
        customer_phone: customerPhone.replace(/\D/g, "") || cpfForPoints || "00000000000",
        order_type: orderType === "table" ? "dine_in" : orderType === "counter" ? "dine_in" : orderType,
        address: orderType === "delivery" ? {
          street,
          number,
          complement,
          reference,
          neighborhood: selectedArea?.name || "",
        } : null,
        items: cart.map(item => ({
          id: item.productId,
          name: item.name,
          quantity: item.quantity,
          price: item.unitPrice,
          notes: item.notes || null,
          selectedVariation: item.variationName ? { name: item.variationName, price: item.unitPrice } : null,
          complements: item.complements,
        })) as Json,
        subtotal,
        total,
        discount: manualDiscountAmount + loyaltyDiscount,
        delivery_fee: deliveryFee,
        payment_method: paymentMethodStr,
        status: orderType === "table" ? "preparing" : "pending",
        order_source: "pdv",
        table_id: selectedTableId || null,
        paid: orderType === "counter" || orderType === "pickup",
      };

      const { data: order, error } = await supabase
        .from("orders")
        .insert(orderData)
        .select()
        .single();

      if (error) throw error;

      // Update table status
      if (selectedTableId && selectedTable?.status !== "occupied") {
        await supabase
          .from("tables")
          .update({ status: "occupied", updated_at: new Date().toISOString() })
          .eq("id", selectedTableId);
      }

      // Deduct loyalty points if reward was applied
      if (appliedReward) {
        await supabase
          .from("customer_points")
          .update({ 
            total_points: supabase.rpc ? undefined : 0, // This will be handled by trigger
          })
          .eq("store_id", store.id)
          .eq("customer_cpf", appliedReward.customerCpf);
        
        // Decrement points manually since RPC may not exist
        const { data: currentPoints } = await supabase
          .from("customer_points")
          .select("total_points")
          .eq("store_id", store.id)
          .eq("customer_cpf", appliedReward.customerCpf)
          .single();
        
        if (currentPoints) {
          await supabase
            .from("customer_points")
            .update({ 
              total_points: Math.max(0, currentPoints.total_points - appliedReward.pointsUsed),
            })
            .eq("store_id", store.id)
            .eq("customer_cpf", appliedReward.customerCpf);
        }
      }

      // Print comanda
      await printOrderComanda(order, finalCustomerName, paymentMethodStr || "A pagar");

      toast.success(`Pedido #${order.order_number} criado!`);
      navigate("/dashboard/pdv");
    } catch (error: any) {
      console.error("Error creating order:", error);
      toast.error(error.message || "Erro ao criar pedido");
    } finally {
      setIsProcessing(false);
    }
  };

  // Print helper
  const printOrderComanda = async (order: any, cliente: string, formaPagamento: string) => {
    const printerWidth = (store?.printer_width as PrinterWidth) || "80mm";
    const selectedTable = tables.find(t => t.id === selectedTableId);
    
    const comandaData: ComandaData = {
      order_number: order.order_number,
      hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      cliente,
      whatsapp: customerPhone || "",
      forma_pagamento: formaPagamento,
      items: cart.flatMap(item => [
        { qty: item.quantity, nome: `${item.name}${item.variationName ? ` (${item.variationName})` : ""}`, observacao: item.notes },
        ...item.complements.map(c => ({ qty: c.quantity, nome: `  + ${c.name}` })),
      ]),
      total,
      taxa_entrega: deliveryFee,
      tipo_servico: orderType === "table" ? "dine_in" : orderType === "counter" ? "dine_in" : orderType,
      mesa: selectedTable?.number,
      endereco: orderType === "delivery" ? `${street}, ${number}${complement ? ` - ${complement}` : ""}` : undefined,
    };

    const shouldPrint =
      (store?.printnode_auto_print && store?.printnode_printer_id) ||
      (isUSBPrintingSupported() && isUSBPrinterConnected());

    if (shouldPrint) {
      const result = await printComanda(comandaData, {
        printerWidth,
        printNodePrinterId: store?.printnode_auto_print ? store?.printnode_printer_id : undefined,
        storeId: store?.id,
        orderId: order.id,
        orderNumber: order.order_number,
        printerName: store?.printnode_printer_name,
        maxRetries: store?.printnode_max_retries ?? 2,
        logoUrl: store?.logo_url,
        storeInfo: {
          nome: store?.name,
          endereco: store?.address,
          telefone: store?.phone,
          whatsapp: store?.whatsapp,
          mensagemPersonalizada: store?.print_footer_message,
        },
      });
      showPrintResultToast(result, order.order_number);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-card px-3 sm:px-4 py-2 flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/dashboard/pdv", { state: { cart } })}
          className="rounded-full h-8 w-8"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-sm font-semibold">Finalizar Pedido</h1>
          <p className="text-[10px] text-muted-foreground">
            {cart.length} {cart.length === 1 ? "item" : "itens"} • {formatCurrency(subtotal)}
          </p>
        </div>
      </header>

      {/* Main content */}
      <ScrollArea className="flex-1">
        <div className="max-w-xl mx-auto p-3 sm:p-4 space-y-3">
          {/* Order Type Selection */}
          <section className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Tipo de Atendimento</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {ORDER_TYPES.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setOrderType(opt.value);
                    if (opt.value !== "table") setSelectedTableId("");
                    if (opt.value !== "delivery") {
                      setStreet("");
                      setNumber("");
                      setComplement("");
                      setReference("");
                      setDeliveryAreaId("");
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-lg border transition-all",
                    orderType === opt.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <opt.icon className={cn(
                    "w-4 h-4",
                    orderType === opt.value ? "text-primary" : "text-muted-foreground"
                  )} />
                  <span className={cn(
                    "text-[10px] font-medium",
                    orderType === opt.value && "text-primary"
                  )}>
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Table Selection */}
          {orderType === "table" && (
            <section className="space-y-2 bg-card rounded-lg border p-3">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" />
                Selecione a Mesa
              </Label>
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
                {tables.map(table => (
                  <button
                    key={table.id}
                    onClick={() => setSelectedTableId(table.id)}
                    className={cn(
                      "p-2 rounded-md border text-center transition-all",
                      selectedTableId === table.id
                        ? "border-primary bg-primary/10"
                        : table.status === "occupied"
                        ? "border-warning/50 bg-warning/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="text-xs font-semibold">{table.number}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Customer Info - Compact layout */}
          <section className="space-y-2 bg-card rounded-lg border p-3">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-primary" />
              Cliente {orderType === "delivery" && <span className="text-destructive">*</span>}
            </Label>

            <div className="grid grid-cols-2 gap-2">
              <Input
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder={orderType === "delivery" ? "Nome *" : "Nome (opcional)"}
                className="h-8 text-xs"
              />
              <Input
                value={formatPhone(customerPhone)}
                onChange={e => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                placeholder={orderType === "delivery" ? "Telefone *" : "Telefone"}
                className="h-8 text-xs"
              />
            </div>
          </section>

          {/* Delivery Address */}
          {orderType === "delivery" && (
            <section className="space-y-2 bg-card rounded-lg border p-3">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                Endereço de Entrega
              </Label>

              {deliveryAreas.length > 0 && (
                <Select value={deliveryAreaId} onValueChange={setDeliveryAreaId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Região de entrega" />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryAreas.map(area => (
                      <SelectItem key={area.id} value={area.id} className="text-xs">
                        {area.name} - {area.fee > 0 ? formatCurrency(area.fee) : "Grátis"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                <Input
                  value={street}
                  onChange={e => setStreet(e.target.value)}
                  placeholder="Rua *"
                  className="h-8 text-xs col-span-2"
                />
                <Input
                  value={number}
                  onChange={e => setNumber(e.target.value)}
                  placeholder="Nº *"
                  className="h-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Input
                  value={complement}
                  onChange={e => setComplement(e.target.value)}
                  placeholder="Complemento"
                  className="h-8 text-xs"
                />
                <Input
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder="Referência"
                  className="h-8 text-xs"
                />
              </div>
            </section>
          )}

          {/* Loyalty Program - Optional, collapsible style */}
          <details className="bg-card rounded-lg border">
            <summary className="p-2.5 cursor-pointer text-xs font-medium text-muted-foreground flex items-center gap-1.5 hover:bg-muted/50">
              <Gift className="w-3.5 h-3.5 text-primary" />
              Programa de Fidelidade (opcional)
            </summary>
            <div className="px-3 pb-3">
              <PDVLoyaltyRedemption
                storeId={store.id}
                subtotal={subtotal}
                onRewardApplied={setAppliedReward}
                appliedReward={appliedReward}
                onCpfForPoints={setCpfForPoints}
                cpfForPoints={cpfForPoints}
              />
            </div>
          </details>

          {/* Manual Discount - Compact */}
          <div className="bg-card rounded-lg border p-2.5">
            <PDVManualDiscount
              subtotal={subtotal - loyaltyDiscount}
              discount={manualDiscount}
              onDiscountChange={setManualDiscount}
            />
          </div>

          {/* Order Summary - Compact */}
          <section className="bg-card rounded-lg border p-3 space-y-2">
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {cart.map(item => {
                const itemTotal = (item.unitPrice + item.complements.reduce((s, c) => s + c.price * c.quantity, 0)) * item.quantity;
                return (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="truncate flex-1">{item.quantity}x {item.name}</span>
                    <span className="font-medium ml-2">{formatCurrency(itemTotal)}</span>
                  </div>
                );
              })}
            </div>

            <Separator className="my-1.5" />

            <div className="space-y-0.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {deliveryFee > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Entrega</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
              )}
              {(manualDiscountAmount > 0 || loyaltyDiscount > 0) && (
                <div className="flex justify-between text-emerald-600">
                  <span>Desconto</span>
                  <span>-{formatCurrency(manualDiscountAmount + loyaltyDiscount)}</span>
                </div>
              )}
            </div>
            
            <div className="flex justify-between text-sm font-bold pt-1 border-t">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(total)}</span>
            </div>
          </section>

          {/* Payment Methods - Compact */}
          <div className="bg-card rounded-lg border p-2.5">
            <PDVPaymentSection
              paymentMethods={paymentMethods}
              totalAmount={total}
              payments={splitPayments}
              onPaymentsChange={setSplitPayments}
            />
          </div>
        </div>
      </ScrollArea>

      {/* Footer - Sticky */}
      <footer className="border-t bg-card p-3 shadow-[0_-2px_10px_-3px_rgba(0,0,0,0.1)]">
        <div className="max-w-xl mx-auto flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard/pdv", { state: { cart } })}
            className="h-10"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Voltar
          </Button>
          <Button
            className="flex-1 gap-2 h-10 text-sm font-semibold"
            disabled={!isFormValid || isProcessing}
            onClick={handleSubmit}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processando...
              </>
            ) : orderType === "table" ? (
              <>
                <ChefHat className="w-4 h-4" />
                Enviar para Cozinha • {formatCurrency(total)}
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Confirmar Pedido • {formatCurrency(total)}
              </>
            )}
          </Button>
        </div>
      </footer>
    </div>
  );
}
