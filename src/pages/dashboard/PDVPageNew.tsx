import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { useOutletContext, useNavigate, useLocation } from "react-router-dom";
import { 
  Monitor, Users, Keyboard, Package, Truck, Store, 
  Coffee, ChefHat, Search, ShoppingCart, Trash2, Plus, 
  Minus, X, MessageSquare, CreditCard, Tag, Gift
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { ComandaData, PrinterWidth } from "@/shared/lib/thermalPrinter";
import {
  printComanda,
  showPrintResultToast,
  isUSBPrintingSupported,
  isUSBPrinterConnected,
} from "@/services/PrintService";

import { PDVPaymentSection } from "@/components/pdv/PDVPaymentSection";
import { PDVLoyaltyRedemption, AppliedReward } from "@/components/pdv/PDVLoyaltyRedemption";
import { PDVManualDiscount, ManualDiscount } from "@/components/pdv/PDVManualDiscount";
import TablesManagement from "@/components/pdv/TablesManagement";
import { usePDVKeyboardShortcuts, PDVShortcutsHelp } from "@/hooks/usePDVKeyboardShortcuts";
import { usePDVProducts, PDVTable, getEffectivePrice } from "@/hooks/usePDVProducts";
import type { PDVProduct } from "@/components/pdv/PDVProductGrid";
import PDVProductCustomizationModal, { SelectedOptions } from "@/components/pdv/PDVProductCustomizationModal";
import { PDVPizzaFlowModal, PizzaOrderData } from "@/components/pdv/PDVPizzaFlowModal";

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

type OrderType = "delivery" | "pickup" | "counter" | "table";

export default function PDVPage() {
  const { store } = useOutletContext<PDVOutletContext>();
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Use the hook that loads data correctly from all option groups
  const {
    products,
    categories,
    tables,
    setTables,
    paymentMethods,
    loading,
    getCategoryOptionGroups,
    getPizzaFlavors,
    getPizzaEdges,
    getPizzaDoughs,
    getBeverageProductsByType,
    pizzaSizes,
    beverageProducts,
  } = usePDVProducts(store?.id);

  // Restore cart from navigation state if returning from checkout
  const locationState = location.state as { cart?: CartItem[] } | null;
  const initialCart = locationState?.cart || [];

  // UI State
  const [activeModule, setActiveModule] = useState<"vendas" | "mesas">("vendas");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>(initialCart);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  // Customization Modal State
  const [customizationModal, setCustomizationModal] = useState<{
    isOpen: boolean;
    product: PDVProduct | null;
    preselectedItemId?: string | null;
  }>({ isOpen: false, product: null });

  // Pizza Flow Modal State
  const [pizzaFlowModal, setPizzaFlowModal] = useState<{
    isOpen: boolean;
    sizeId: string | null;
    categoryId: string | null;
    sizeName: string;
    basePrice: number;
    maxFlavors: number;
  }>({ isOpen: false, sizeId: null, categoryId: null, sizeName: "", basePrice: 0, maxFlavors: 1 });

  // Beverage Selection Modal
  const [beverageModal, setBeverageModal] = useState<{
    isOpen: boolean;
    typeId: string | null;
    typeName: string;
  }>({ isOpen: false, typeId: null, typeName: "" });

  const [checkoutModal, setCheckoutModal] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>("counter");
  const [selectedTable, setSelectedTable] = useState<PDVTable | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Discounts
  const [manualDiscount, setManualDiscount] = useState<ManualDiscount | null>(null);
  const [appliedReward, setAppliedReward] = useState<AppliedReward | null>(null);
  const [cpfForPoints, setCpfForPoints] = useState("");
  const [splitPayments, setSplitPayments] = useState<{ methodId: string; methodName: string; amount: number }[]>([]);

  // Mobile cart visibility state
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Set first category as active when data loads
  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0].id);
    }
  }, [categories, activeCategory]);

  // Filtered products
  const displayProducts = useMemo(() => {
    let filtered = activeCategory
      ? products.filter(p => p.category_id === activeCategory)
      : products;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = products.filter(p => p.name.toLowerCase().includes(query));
    }

    return filtered;
  }, [products, activeCategory, searchQuery]);

  // Calculations
  const subtotal = cart.reduce((sum, item) => {
    const complementsTotal = item.complements.reduce((s, c) => s + c.price * c.quantity, 0);
    return sum + (item.unitPrice + complementsTotal) * item.quantity;
  }, 0);

  const deliveryFee = orderType === "delivery" ? (store?.delivery_fee || 0) : 0;

  const manualDiscountAmount = manualDiscount
    ? manualDiscount.type === "percentage"
      ? (subtotal * manualDiscount.value) / 100
      : manualDiscount.value
    : 0;

  const loyaltyDiscount = appliedReward?.discountAmount ?? 0;
  const total = Math.max(0, subtotal + deliveryFee - manualDiscountAmount - loyaltyDiscount);

  // Product click handler
  const handleProductClick = useCallback((product: PDVProduct) => {
    // Pizza sizes open pizza flow
    if (product.sourceType === "pizza_size") {
      const size = pizzaSizes.find(s => s.id === product.sourceId);
      if (size) {
        setPizzaFlowModal({
          isOpen: true,
          sizeId: size.id,
          categoryId: size.categoryId,
          sizeName: size.name,
          basePrice: size.basePrice,
          maxFlavors: size.maxFlavors,
        });
      }
      return;
    }

    // Beverage types open beverage selection
    if (product.sourceType === "beverage") {
      setBeverageModal({
        isOpen: true,
        typeId: product.sourceId,
        typeName: product.name,
      });
      return;
    }

    // Check if category has option groups (for customization)
    const groups = getCategoryOptionGroups(product.category_id, true); // Exclude primary group
    
    if (groups.length > 0) {
      // Open customization modal with ALL groups
      setCustomizationModal({
        isOpen: true,
        product,
        preselectedItemId: product.sourceType === "primary_item" ? product.sourceId : null,
      });
      return;
    }

    // Direct add for products without options
    addToCart(product);
  }, [getCategoryOptionGroups, pizzaSizes]);

  // Handle customization confirm
  const handleCustomizationConfirm = useCallback((selections: SelectedOptions, notes: string) => {
    const product = customizationModal.product;
    if (!product) return;

    const groups = getCategoryOptionGroups(product.category_id, true);
    const complements: CartItem["complements"] = [];

    selections.items.forEach((qty, itemId) => {
      // Skip preselected item
      if (itemId === customizationModal.preselectedItemId) return;
      
      const item = groups.flatMap(g => g.items).find(i => i.id === itemId);
      if (item && qty > 0) {
        complements.push({
          name: item.name,
          quantity: qty,
          price: getEffectivePrice(item),
        });
      }
    });

    const basePrice = product.promotional_price ?? product.price;
    
    setCart(prev => [
      ...prev,
      {
        id: `${product.id}-${Date.now()}`,
        productId: product.sourceId || product.id,
        name: product.name,
        quantity: 1,
        unitPrice: basePrice,
        notes: notes || undefined,
        complements,
      },
    ]);

    toast.success(`${product.name} adicionado`);
    setCustomizationModal({ isOpen: false, product: null });
  }, [customizationModal, getCategoryOptionGroups]);

  // Handle pizza flow confirm
  const handlePizzaConfirm = useCallback((data: PizzaOrderData) => {
    const flavorNames = data.flavors.map(f => f.name).join(" / ");
    const complements: CartItem["complements"] = [];
    
    // Add edge as complement
    if (data.edge) {
      complements.push({
        name: `Borda: ${data.edge.name}`,
        quantity: 1,
        price: data.edge.price,
      });
    }
    
    // Add dough as complement
    if (data.dough) {
      complements.push({
        name: `Massa: ${data.dough.name}`,
        quantity: 1,
        price: data.dough.price,
      });
    }
    
    // Add surcharges as complements
    data.flavors.forEach(flavor => {
      if (flavor.surcharge > 0) {
        complements.push({
          name: `Adicional ${flavor.name}`,
          quantity: 1,
          price: flavor.surcharge,
        });
      }
    });

    // Calculate base price (pizza size + highest flavor price)
    const highestFlavorPrice = data.flavors.length > 0
      ? Math.max(...data.flavors.map(f => f.price))
      : 0;
    const basePrice = pizzaFlowModal.basePrice + highestFlavorPrice;

    setCart(prev => [
      ...prev,
      {
        id: `pizza-${data.sizeId}-${Date.now()}`,
        productId: data.sizeId,
        name: `Pizza ${data.sizeName} - ${flavorNames}`,
        quantity: 1,
        unitPrice: basePrice,
        notes: data.notes || undefined,
        complements,
      },
    ]);

    toast.success(`Pizza ${data.sizeName} adicionada`);
    setPizzaFlowModal({ isOpen: false, sizeId: null, categoryId: null, sizeName: "", basePrice: 0, maxFlavors: 1 });
  }, [pizzaFlowModal.basePrice]);

  // Handle beverage selection
  const handleBeverageSelect = useCallback((beverageProduct: typeof beverageProducts[0]) => {
    const price = beverageProduct.promotionalPrice ?? beverageProduct.price;
    
    setCart(prev => [
      ...prev,
      {
        id: `bev-${beverageProduct.id}-${Date.now()}`,
        productId: beverageProduct.id,
        name: beverageProduct.name,
        quantity: 1,
        unitPrice: price,
        complements: [],
      },
    ]);

    toast.success(`${beverageProduct.name} adicionado`);
    setBeverageModal({ isOpen: false, typeId: null, typeName: "" });
  }, []);

  // Add to cart directly
  const addToCart = useCallback((product: PDVProduct) => {
    const price = product.promotional_price ?? product.price;
    setCart(prev => [
      ...prev,
      {
        id: `${product.id}-${Date.now()}`,
        productId: product.sourceId || product.id,
        name: product.name,
        quantity: 1,
        unitPrice: price,
        complements: [],
      },
    ]);
    toast.success(`${product.name} adicionado`);
  }, []);

  // Cart operations
  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item =>
          item.id === itemId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const removeItem = (itemId: string) => {
    setCart(prev => prev.filter(item => item.id !== itemId));
  };

  const updateNotes = (itemId: string, notes: string) => {
    setCart(prev => prev.map(item => (item.id === itemId ? { ...item, notes } : item)));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
    setManualDiscount(null);
    setAppliedReward(null);
    setCpfForPoints("");
    setSplitPayments([]);
    setSelectedTable(null);
    setOrderType("counter");
  };

  // Open checkout page
  const handleFinishOrder = () => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    // Navigate to checkout page with cart data
    navigate("/dashboard/pdv/checkout", { state: { cart } });
  };

  // Save order
  const handleSaveOrder = async () => {
    // Validations
    if (orderType === "delivery" && (!customerName || !customerPhone || !customerAddress)) {
      toast.error("Preencha nome, telefone e endereço para delivery");
      return;
    }
    if (orderType === "table" && !selectedTable) {
      toast.error("Selecione uma mesa");
      return;
    }
    if ((orderType === "counter" || orderType === "pickup") && splitPayments.length === 0) {
      toast.error("Selecione forma de pagamento");
      return;
    }

    const totalPaid = splitPayments.reduce((sum, p) => sum + p.amount, 0);
    if ((orderType === "counter" || orderType === "pickup") && totalPaid < total) {
      toast.error("Pagamento incompleto");
      return;
    }

    setIsProcessing(true);
    try {
      const paymentMethodStr = splitPayments.length > 0
        ? splitPayments.length === 1
          ? splitPayments[0].methodName
          : splitPayments.map(p => `${p.methodName}: ${formatCurrency(p.amount)}`).join(" | ")
        : null;

      const orderData = {
        store_id: store.id,
        customer_name: customerName || (selectedTable ? `Mesa ${selectedTable.number}` : "Balcão"),
        customer_phone: customerPhone || cpfForPoints || "00000000000",
        order_type: orderType === "table" ? "dine_in" : orderType === "counter" ? "dine_in" : orderType,
        address: orderType === "delivery" ? { street: customerAddress } : null,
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
        table_id: selectedTable?.id || null,
        paid: orderType === "counter" || orderType === "pickup",
      };

      const { data: order, error } = await supabase
        .from("orders")
        .insert(orderData)
        .select()
        .single();

      if (error) throw error;

      // Update table status
      if (selectedTable && selectedTable.status !== "occupied") {
        await supabase
          .from("tables")
          .update({ status: "occupied", updated_at: new Date().toISOString() })
          .eq("id", selectedTable.id);
      }

      // Print comanda
      await printOrderComanda(order, customerName || `Mesa ${selectedTable?.number || "Balcão"}`, paymentMethodStr || "A pagar");

      toast.success(`Pedido #${order.order_number} criado!`);
      setCheckoutModal(false);
      clearCart();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar pedido");
    } finally {
      setIsProcessing(false);
    }
  };

  // Print helper
  const printOrderComanda = async (order: any, cliente: string, formaPagamento: string) => {
    const printerWidth = (store?.printer_width as PrinterWidth) || "80mm";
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
      endereco: orderType === "delivery" ? customerAddress : undefined,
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

  // Keyboard shortcuts
  usePDVKeyboardShortcuts({
    onFinishOrder: () => cart.length > 0 && activeModule === "vendas" && handleFinishOrder(),
    onClearCart: () => cart.length > 0 && activeModule === "vendas" && clearCart(),
    onToggleDiscount: () => {},
    onSearchFocus: () => searchInputRef.current?.focus(),
    onOpenTables: () => setActiveModule("mesas"),
    enabled: true,
  });

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Carregando PDV...</span>
        </div>
      </div>
    );
  }

  // Get current category option groups for customization modal
  const currentCategoryGroups = customizationModal.product
    ? getCategoryOptionGroups(customizationModal.product.category_id, true)
    : [];

  // Get beverage products for selected type
  const currentBeverageProducts = beverageModal.typeId
    ? getBeverageProductsByType(beverageModal.typeId)
    : [];


  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="border-b bg-background px-2 sm:px-4 py-2 flex items-center justify-between gap-2">
        <Tabs value={activeModule} onValueChange={v => setActiveModule(v as any)} className="flex-1">
          <TabsList className="h-8 sm:h-9 bg-muted/50">
            <TabsTrigger value="vendas" className="text-xs sm:text-sm gap-1 sm:gap-2 px-2 sm:px-4">
              <Monitor className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Vendas</span>
            </TabsTrigger>
            <TabsTrigger value="mesas" className="text-xs sm:text-sm gap-1 sm:gap-2 px-2 sm:px-4">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Mesas</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Mobile cart button */}
        {activeModule === "vendas" && cart.length > 0 && (
          <Button 
            variant="default" 
            size="sm" 
            className="lg:hidden gap-1.5 h-8"
            onClick={() => setMobileCartOpen(true)}
          >
            <ShoppingCart className="w-4 h-4" />
            <Badge variant="secondary" className="text-[10px] px-1.5 bg-primary-foreground text-primary">{cart.length}</Badge>
          </Button>
        )}

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hidden md:flex">
              <Keyboard className="w-4 h-4" />
              Atalhos
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72" align="end">
            <PDVShortcutsHelp />
          </PopoverContent>
        </Popover>
      </div>

      {activeModule === "vendas" ? (
        <div className="flex-1 flex gap-1 sm:gap-2 p-1 sm:p-2 overflow-hidden">
          {/* Categories sidebar - horizontal on mobile, vertical on desktop */}
          <div className="hidden sm:flex w-28 md:w-36 lg:w-40 flex-shrink-0 bg-card border rounded-lg flex-col">
            <div className="p-2 border-b">
              <span className="text-[10px] md:text-xs font-medium text-muted-foreground uppercase">Categorias</span>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-1 sm:p-1.5 space-y-0.5 sm:space-y-1">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSearchQuery("");
                    }}
                    className={cn(
                      "w-full flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-md text-left text-[11px] sm:text-sm transition-all",
                      activeCategory === cat.id
                        ? "bg-primary text-primary-foreground font-medium"
                        : "hover:bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {cat.icon ? (
                      <span className="text-xs sm:text-sm">{cat.icon}</span>
                    ) : (
                      <Package className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    )}
                    <span className="truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Mobile categories - horizontal scroll */}
          <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t p-1.5 pb-safe">
            <div className="flex gap-1.5 px-1 overflow-x-auto scrollbar-hide">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setSearchQuery("");
                  }}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] whitespace-nowrap transition-all flex-shrink-0",
                    activeCategory === cat.id
                      ? "bg-primary text-primary-foreground font-medium"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {cat.icon && <span className="text-xs">{cat.icon}</span>}
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Products grid */}
          <div className="flex-1 flex flex-col min-w-0 bg-card border rounded-lg pb-14 sm:pb-0">
            <div className="p-1.5 sm:p-2 border-b">
              <div className="relative">
                <Search className="absolute left-2 sm:left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Buscar... (F3)"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-7 sm:pl-8 h-7 sm:h-8 bg-muted/50 border-0 text-xs sm:text-sm"
                />
              </div>
            </div>

            <ScrollArea className="flex-1 p-1.5 sm:p-2">
              {displayProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 sm:h-40 text-muted-foreground">
                  <Package className="w-8 h-8 sm:w-10 sm:h-10 mb-2 opacity-30" />
                  <p className="text-xs sm:text-sm">Nenhum produto</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-1.5 sm:gap-2">
                  {displayProducts.map(product => {
                    const price = product.promotional_price ?? product.price;
                    const hasOptions = product.hasComplements;

                    return (
                      <button
                        key={product.id}
                        onClick={() => handleProductClick(product)}
                        className="group relative flex flex-col p-1.5 sm:p-2 rounded-lg border bg-background hover:border-primary hover:shadow-sm transition-all text-left focus:outline-none focus:ring-2 focus:ring-primary active:scale-[0.98]"
                      >
                        {hasOptions && (
                          <Badge className="absolute top-1 right-1 text-[8px] sm:text-[9px] px-1 py-0">
                            <Plus className="w-2 h-2" />
                          </Badge>
                        )}

                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full aspect-square sm:h-12 object-cover rounded mb-1 sm:mb-1.5"
                          />
                        ) : (
                          <div className="w-full aspect-square sm:h-12 bg-muted rounded mb-1 sm:mb-1.5 flex items-center justify-center">
                            <Package className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground/40" />
                          </div>
                        )}

                        <p className="font-medium text-[10px] sm:text-xs line-clamp-2 mb-auto leading-tight">{product.name}</p>

                        <div className="mt-1">
                          <span className="text-[10px] sm:text-xs font-bold text-primary">{formatCurrency(price)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Cart panel - Desktop */}
          <div className="hidden lg:flex w-64 xl:w-72 flex-shrink-0 flex-col bg-card border rounded-lg">
            <div className="p-2 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-sm">Pedido</span>
                  {cart.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1.5">{cart.length}</Badge>
                  )}
                </div>
                {cart.length > 0 && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={clearCart}>
                    <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                )}
              </div>
            </div>

            <ScrollArea className="flex-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground p-4">
                  <ShoppingCart className="w-8 h-8 mb-2 opacity-20" />
                  <p className="text-xs">Clique nos produtos</p>
                </div>
              ) : (
                <div className="p-2 space-y-2">
                  {cart.map(item => (
                    <div key={item.id} className="p-2 bg-muted/30 rounded-md space-y-1.5">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-xs leading-tight">
                            {item.name}
                            {item.variationName && (
                              <span className="text-muted-foreground font-normal"> ({item.variationName})</span>
                            )}
                          </p>
                          {item.complements.length > 0 && (
                            <div className="mt-0.5">
                              {item.complements.map((c, i) => (
                                <p key={i} className="text-[9px] text-muted-foreground">
                                  + {c.quantity}x {c.name}
                                </p>
                              ))}
                            </div>
                          )}
                          <p className="text-[10px] font-semibold text-primary mt-0.5">
                            {formatCurrency((item.unitPrice + item.complements.reduce((s, c) => s + c.price * c.quantity, 0)) * item.quantity)}
                          </p>
                        </div>

                        <div className="flex items-center gap-0.5">
                          <Button variant="outline" size="icon" className="h-5 w-5" onClick={() => updateQuantity(item.id, -1)}>
                            <Minus className="w-2.5 h-2.5" />
                          </Button>
                          <span className="w-5 text-center text-xs font-medium">{item.quantity}</span>
                          <Button variant="outline" size="icon" className="h-5 w-5" onClick={() => updateQuantity(item.id, 1)}>
                            <Plus className="w-2.5 h-2.5" />
                          </Button>
                        </div>

                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => removeItem(item.id)}>
                          <X className="w-2.5 h-2.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                        <Input
                          placeholder="Obs..."
                          value={item.notes || ""}
                          onChange={e => updateNotes(item.id, e.target.value)}
                          className="h-5 text-[10px] bg-background px-1.5"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <div className="p-2 border-t space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between font-bold text-sm">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(subtotal)}</span>
              </div>

              <Button
                className="w-full h-9 text-sm font-semibold gap-2"
                disabled={cart.length === 0}
                onClick={handleFinishOrder}
              >
                <CreditCard className="w-4 h-4" />
                Finalizar (F12)
              </Button>
            </div>
          </div>

          {/* Mobile Cart Sheet */}
          {mobileCartOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setMobileCartOpen(false)}>
              <div 
                className="absolute right-0 top-0 bottom-0 w-[85vw] max-w-sm bg-card flex flex-col animate-in slide-in-from-right"
                onClick={e => e.stopPropagation()}
              >
                <div className="p-3 border-b flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-primary" />
                    <span className="font-semibold">Pedido</span>
                    {cart.length > 0 && (
                      <Badge variant="secondary" className="text-xs px-2">{cart.length}</Badge>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setMobileCartOpen(false)}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <ScrollArea className="flex-1">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground p-4">
                      <ShoppingCart className="w-12 h-12 mb-3 opacity-20" />
                      <p className="text-sm">Carrinho vazio</p>
                    </div>
                  ) : (
                    <div className="p-3 space-y-3">
                      {cart.map(item => (
                        <div key={item.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                          <div className="flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm leading-tight">
                                {item.name}
                                {item.variationName && (
                                  <span className="text-muted-foreground font-normal"> ({item.variationName})</span>
                                )}
                              </p>
                              {item.complements.length > 0 && (
                                <div className="mt-1">
                                  {item.complements.map((c, i) => (
                                    <p key={i} className="text-xs text-muted-foreground">
                                      + {c.quantity}x {c.name}
                                    </p>
                                  ))}
                                </div>
                              )}
                              <p className="text-sm font-semibold text-primary mt-1">
                                {formatCurrency((item.unitPrice + item.complements.reduce((s, c) => s + c.price * c.quantity, 0)) * item.quantity)}
                              </p>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeItem(item.id)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, -1)}>
                                <Minus className="w-3.5 h-3.5" />
                              </Button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, 1)}>
                                <Plus className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>

                <div className="p-3 border-t space-y-3 bg-background">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(subtotal)}</span>
                  </div>

                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(subtotal)}</span>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={clearCart}>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Limpar
                    </Button>
                    <Button
                      className="flex-1 gap-2"
                      disabled={cart.length === 0}
                      onClick={() => {
                        setMobileCartOpen(false);
                        handleFinishOrder();
                      }}
                    >
                      <CreditCard className="w-4 h-4" />
                      Finalizar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <TablesManagement store={store} />
        </div>
      )}

      {/* Product Customization Modal */}
      <PDVProductCustomizationModal
        isOpen={customizationModal.isOpen}
        onClose={() => setCustomizationModal({ isOpen: false, product: null })}
        productName={customizationModal.product?.name || ""}
        productDescription={customizationModal.product?.description}
        productImage={customizationModal.product?.image_url}
        basePrice={customizationModal.product?.promotional_price ?? customizationModal.product?.price ?? 0}
        groups={currentCategoryGroups}
        preselectedItemId={customizationModal.preselectedItemId}
        onConfirm={handleCustomizationConfirm}
      />

      {/* Pizza Flow Modal */}
      <PDVPizzaFlowModal
        isOpen={pizzaFlowModal.isOpen}
        onClose={() => setPizzaFlowModal({ isOpen: false, sizeId: null, categoryId: null, sizeName: "", basePrice: 0, maxFlavors: 1 })}
        sizeName={pizzaFlowModal.sizeName}
        sizeId={pizzaFlowModal.sizeId || ""}
        categoryId={pizzaFlowModal.categoryId || ""}
        maxFlavors={pizzaFlowModal.maxFlavors}
        basePrice={pizzaFlowModal.basePrice}
        loadFlavors={getPizzaFlavors}
        loadEdges={getPizzaEdges}
        loadDoughs={getPizzaDoughs}
        onConfirm={handlePizzaConfirm}
      />

      {/* Beverage Selection Modal */}
      <Dialog open={beverageModal.isOpen} onOpenChange={open => !open && setBeverageModal({ isOpen: false, typeId: null, typeName: "" })}>
        <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{beverageModal.typeName}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 -mx-6 px-6">
            <div className="space-y-2 pb-4">
              {currentBeverageProducts.map(bev => {
                const price = bev.promotionalPrice ?? bev.price;
                return (
                  <button
                    key={bev.id}
                    onClick={() => handleBeverageSelect(bev)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg border hover:border-primary hover:bg-muted/30 transition-all text-left"
                  >
                    {bev.imageUrl ? (
                      <img src={bev.imageUrl} alt={bev.name} className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                        <Coffee className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{bev.name}</p>
                      {bev.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{bev.description}</p>
                      )}
                    </div>
                    <span className="font-bold text-primary">{formatCurrency(price)}</span>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Checkout now handled by separate page */}
    </div>
  );
}
