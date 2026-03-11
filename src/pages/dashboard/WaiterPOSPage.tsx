import { useState, useCallback, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { 
  Plus, Minus, Check, X, Tag, ShoppingCart, Trash2, MessageSquare, 
  Search, Package
} from "lucide-react";
import { PDVPaymentSection, SplitPayment } from "@/components/pdv/PDVPaymentSection";
import { PDVTableSelectionModal } from "@/components/pdv/PDVTableSelectionModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { usePDVProducts, PDVTable, getEffectivePrice } from "@/hooks/usePDVProducts";
import type { PDVProduct } from "@/components/pdv/PDVProductGrid";
import PDVProductCustomizationModal, { SelectedOptions } from "@/components/pdv/PDVProductCustomizationModal";
import { PDVPizzaFlowModal, PizzaOrderData } from "@/components/pdv/PDVPizzaFlowModal";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";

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

export default function WaiterPOSPage() {
  const { store } = useOutletContext<{ store: any }>();
  const { staffId, name: waiterName } = useStaffAuth();
  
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

  // UI State
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Cart drawer state
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Table selection modal
  const [isTableSelectionOpen, setIsTableSelectionOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<PDVTable | null>(null);
  const [isCounter, setIsCounter] = useState(true);
  
  // Payment modal
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [splitPayments, setSplitPayments] = useState<SplitPayment[]>([]);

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

  // Set first category as active when data loads
  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0].id);
    }
  }, [categories, activeCategory]);

  // Auto-set customer name with waiter name
  useEffect(() => {
    if (waiterName && customerName === "") {
      setCustomerName(`Garçom: ${waiterName}`);
    }
  }, [waiterName, customerName]);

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

  const total = subtotal;
  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Product click handler
  const handleProductClick = useCallback((product: PDVProduct) => {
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

    if (product.sourceType === "beverage") {
      setBeverageModal({
        isOpen: true,
        typeId: product.sourceId,
        typeName: product.name,
      });
      return;
    }

    const groups = getCategoryOptionGroups(product.category_id, true);
    
    if (groups.length > 0) {
      setCustomizationModal({
        isOpen: true,
        product,
        preselectedItemId: product.sourceType === "primary_item" ? product.sourceId : null,
      });
      return;
    }

    addToCart(product);
  }, [getCategoryOptionGroups, pizzaSizes]);

  // Handle customization confirm
  const handleCustomizationConfirm = useCallback((selections: SelectedOptions, notes: string) => {
    const product = customizationModal.product;
    if (!product) return;

    const groups = getCategoryOptionGroups(product.category_id, true);
    const complements: CartItem["complements"] = [];

    selections.items.forEach((qty, itemId) => {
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
    
    if (data.edge) {
      complements.push({
        name: `Borda: ${data.edge.name}`,
        quantity: 1,
        price: data.edge.price,
      });
    }
    
    if (data.dough) {
      complements.push({
        name: `Massa: ${data.dough.name}`,
        quantity: 1,
        price: data.dough.price,
      });
    }
    
    data.flavors.forEach(flavor => {
      if (flavor.surcharge > 0) {
        complements.push({
          name: `Adicional ${flavor.name}`,
          quantity: 1,
          price: flavor.surcharge,
        });
      }
    });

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

  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedTable(null);
    setIsCounter(true);
    setSplitPayments([]);
    if (waiterName) {
      setCustomerName(`Garçom: ${waiterName}`);
    } else {
      setCustomerName("");
    }
  }, [waiterName]);

  const handleFinishOrder = () => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    setIsCartOpen(false);
    setIsTableSelectionOpen(true);
  };

  const handleTableSelected = async (table: PDVTable | null, isCounterOrder: boolean) => {
    if (table) {
      setSelectedTable(table);
      setIsCounter(false);
      
      if (table.status === "available") {
        await supabase
          .from("tables")
          .update({ status: "occupied", updated_at: new Date().toISOString() })
          .eq("id", table.id);
          
        setTables(prev => prev.map(t => 
          t.id === table.id ? { ...t, status: "occupied" } : t
        ));
      }
      
      await handleSendToKitchen(table);
    } else {
      setSelectedTable(null);
      setIsCounter(true);
      setIsPaymentOpen(true);
    }
  };

  const handleSendToKitchen = async (table: PDVTable) => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    
    setIsSaving(true);
    
    try {
      const orderData = {
        store_id: store.id,
        customer_name: `Mesa ${table.number} - ${waiterName || 'Garçom'}`,
        customer_phone: "00000000000",
        order_type: "dine_in",
        staff_id: staffId,
        items: cart.map(cartItem => ({
          id: cartItem.productId,
          name: cartItem.name,
          quantity: cartItem.quantity,
          price: cartItem.unitPrice,
          notes: cartItem.notes || null,
          complements: cartItem.complements,
        })) as Json,
        subtotal,
        total,
        discount: 0,
        delivery_fee: 0,
        payment_method: null,
        status: "preparing",
        order_source: "waiter",
        table_id: table.id,
        paid: false,
      };
      
      const { data: order, error } = await supabase
        .from("orders")
        .insert(orderData)
        .select()
        .single();
        
      if (error) throw error;
      
      toast.success(`Pedido #${order.order_number} enviado para cozinha - Mesa ${table.number}`);
      clearCart();
      
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar pedido");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOrder = async () => {
    if (cart.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    
    const totalPaid = splitPayments.reduce((sum, p) => sum + p.amount, 0);
    if (splitPayments.length === 0 || totalPaid < total) {
      toast.error("Pagamento incompleto");
      return;
    }
    
    setIsSaving(true);
    
    try {
      const paymentMethodStr = splitPayments.length === 1 
        ? splitPayments[0].methodName 
        : splitPayments.map(p => `${p.methodName}: ${formatCurrency(p.amount)}`).join(" | ");
      
      const orderData = {
        store_id: store.id,
        customer_name: customerName || `Balcão - ${waiterName}`,
        customer_phone: "00000000000",
        order_type: "counter",
        staff_id: staffId,
        items: cart.map(cartItem => ({
          id: cartItem.productId,
          name: cartItem.name,
          quantity: cartItem.quantity,
          price: cartItem.unitPrice,
          notes: cartItem.notes || null,
          complements: cartItem.complements,
        })) as Json,
        subtotal,
        total,
        discount: 0,
        delivery_fee: 0,
        payment_method: paymentMethodStr,
        payment_change: totalPaid > total ? totalPaid - total : null,
        status: "completed",
        paid: true,
        order_source: "waiter",
      };
      
      const { data: order, error } = await supabase
        .from("orders")
        .insert(orderData)
        .select()
        .single();
        
      if (error) throw error;
      
      toast.success(`Pedido #${order.order_number} finalizado com sucesso!`);
      setIsPaymentOpen(false);
      clearCart();
      
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar pedido");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Carregando cardápio...</span>
        </div>
      </div>
    );
  }

  const beverageProductsForModal = beverageModal.typeId 
    ? getBeverageProductsByType(beverageModal.typeId) 
    : [];

  return (
    <div className="h-full flex flex-col relative pb-4">
      {/* Mobile Header with Search */}
      <div className="bg-background pb-2 pt-1 shrink-0">
        <div className="flex items-center gap-2 px-2">
          {isSearchOpen ? (
            <div className="flex-1 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar produto..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-9 h-10"
                  autoFocus
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0"
                onClick={() => {
                  setSearchQuery("");
                  setIsSearchOpen(false);
                }}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                <span className="font-semibold text-sm">
                  {selectedTable ? `Mesa ${selectedTable.number}` : "Cardápio"}
                </span>
                {cartItemsCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {cartItemsCount} {cartItemsCount === 1 ? 'item' : 'itens'}
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setIsSearchOpen(true)}
              >
                <Search className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>

        {/* Categories - Horizontal scroll at top */}
        <div className="mt-2 px-2">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSearchQuery("");
                }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0",
                  "min-h-[36px] touch-manipulation",
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {cat.icon && <span className="text-sm">{cat.icon}</span>}
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid - Main Content */}
      <ScrollArea className="flex-1 px-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pb-4">
          {displayProducts.map(product => {
            const price = product.promotional_price ?? product.price;
            const hasPromo = product.promotional_price !== null;
            
            return (
              <Card
                key={product.id}
                onClick={() => handleProductClick(product)}
                className="p-2.5 cursor-pointer active:scale-[0.98] transition-transform border-transparent hover:border-primary/50 relative"
              >
                {product.isInventory && (
                  <Badge variant="secondary" className="absolute top-1.5 right-1.5 text-[8px] px-1 py-0">
                    Estoque
                  </Badge>
                )}
                {product.hasComplements && (
                  <Badge className="absolute top-1.5 right-1.5 text-[8px] px-1 py-0">
                    +Opções
                  </Badge>
                )}
                {product.sourceType === "pizza_size" && (
                  <Badge variant="outline" className="absolute top-1.5 right-1.5 text-[8px] px-1 py-0 bg-background border-primary text-primary">
                    🍕
                  </Badge>
                )}
                {product.sourceType === "beverage" && (
                  <Badge variant="outline" className="absolute top-1.5 right-1.5 text-[8px] px-1 py-0 bg-background">
                    🥤
                  </Badge>
                )}
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-16 object-cover rounded-md mb-1.5"
                    loading="lazy"
                  />
                )}
                <p className="font-medium text-xs line-clamp-2 leading-tight">{product.name}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <p className="text-primary font-bold text-sm">
                    {formatCurrency(price)}
                  </p>
                  {hasPromo && (
                    <p className="text-[10px] text-muted-foreground line-through">
                      {formatCurrency(product.price)}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
          
          {displayProducts.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">
                {categories.length === 0 
                  ? "Cadastre categorias e produtos"
                  : "Nenhum produto encontrado"}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Floating Cart Button - Positioned above bottom nav */}
      {cart.length > 0 && (
        <div className="fixed bottom-24 right-4 z-30">
          <Button
            size="lg"
            className="rounded-full h-14 w-14 shadow-xl relative touch-manipulation"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart className="w-5 h-5" />
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]">
              {cartItemsCount}
            </Badge>
          </Button>
        </div>
      )}

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <div className="fixed bottom-20 right-3 z-30">
          <Button
            size="lg"
            className="rounded-full h-14 w-14 shadow-xl relative touch-manipulation"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart className="w-5 h-5" />
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]">
              {cartItemsCount}
            </Badge>
          </Button>
        </div>
      )}

      {/* Cart Sheet - Full screen on mobile */}
      <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-0 rounded-t-2xl">
          <SheetHeader className="p-4 border-b shrink-0">
            <div className="flex items-center justify-between">
              <SheetTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Pedido Atual
              </SheetTitle>
              {cart.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCart} className="text-destructive">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Limpar
                </Button>
              )}
            </div>
          </SheetHeader>
          
          {/* Cart Items */}
          <ScrollArea className="flex-1 p-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <ShoppingCart className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">Carrinho vazio</p>
                <p className="text-xs mt-1">Clique nos produtos para adicionar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map(cartItem => {
                  const complementsTotal = cartItem.complements.reduce((s, c) => s + c.price * c.quantity, 0);
                  const itemTotal = (cartItem.unitPrice + complementsTotal) * cartItem.quantity;
                  
                  return (
                    <div key={cartItem.id} className="p-3 bg-muted/30 rounded-xl space-y-2">
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm leading-tight">{cartItem.name}</p>
                          {cartItem.complements.length > 0 && (
                            <div className="mt-1 space-y-0.5">
                              {cartItem.complements.map((c, idx) => (
                                <p key={idx} className="text-[10px] text-muted-foreground">
                                  + {c.quantity}x {c.name}
                                </p>
                              ))}
                            </div>
                          )}
                          <p className="text-sm text-primary font-bold mt-1">
                            {formatCurrency(itemTotal)}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-full touch-manipulation"
                            onClick={() => updateQuantity(cartItem.id, -1)}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="w-8 text-center font-bold">{cartItem.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 rounded-full touch-manipulation"
                            onClick={() => updateQuantity(cartItem.id, 1)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 touch-manipulation"
                          onClick={() => removeItem(cartItem.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Notes field */}
                      <div className="flex items-start gap-2">
                        <MessageSquare className="w-4 h-4 text-muted-foreground mt-2.5 shrink-0" />
                        <Input
                          placeholder="Observação do item..."
                          value={cartItem.notes || ""}
                          onChange={(e) => updateNotes(cartItem.id, e.target.value)}
                          className="h-9 text-sm"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
          
          {/* Cart Footer */}
          <SheetFooter className="p-4 border-t flex-col gap-3 shrink-0 safe-area-pb">
            <div className="flex items-center justify-between w-full text-lg font-bold">
              <span>Total</span>
              <span className="text-primary text-xl">{formatCurrency(total)}</span>
            </div>
            
            <Button
              className="w-full gap-2 h-12 text-base touch-manipulation"
              size="lg"
              disabled={cart.length === 0}
              onClick={handleFinishOrder}
            >
              <ShoppingCart className="w-5 h-5" />
              Enviar Pedido
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Table Selection Modal */}
      <PDVTableSelectionModal
        isOpen={isTableSelectionOpen}
        onClose={() => setIsTableSelectionOpen(false)}
        tables={tables}
        onSelectTable={handleTableSelected}
        customerName={customerName}
        onCustomerNameChange={setCustomerName}
      />

      {/* Product Customization Modal */}
      {customizationModal.product && (
        <PDVProductCustomizationModal
          isOpen={customizationModal.isOpen}
          onClose={() => setCustomizationModal({ isOpen: false, product: null })}
          productName={customizationModal.product.name}
          productDescription={customizationModal.product.description}
          productImage={customizationModal.product.image_url}
          basePrice={customizationModal.product.promotional_price ?? customizationModal.product.price}
          groups={getCategoryOptionGroups(customizationModal.product.category_id, true)}
          preselectedItemId={customizationModal.preselectedItemId}
          onConfirm={handleCustomizationConfirm}
        />
      )}

      {/* Pizza Flow Modal */}
      {pizzaFlowModal.sizeId && pizzaFlowModal.categoryId && (
        <PDVPizzaFlowModal
          isOpen={pizzaFlowModal.isOpen}
          onClose={() => setPizzaFlowModal({ isOpen: false, sizeId: null, categoryId: null, sizeName: "", basePrice: 0, maxFlavors: 1 })}
          sizeId={pizzaFlowModal.sizeId}
          categoryId={pizzaFlowModal.categoryId}
          sizeName={pizzaFlowModal.sizeName}
          basePrice={pizzaFlowModal.basePrice}
          maxFlavors={pizzaFlowModal.maxFlavors}
          onConfirm={handlePizzaConfirm}
          loadFlavors={getPizzaFlavors}
          loadEdges={getPizzaEdges}
          loadDoughs={getPizzaDoughs}
        />
      )}

      {/* Beverage Selection Modal */}
      <Sheet open={beverageModal.isOpen} onOpenChange={(open) => !open && setBeverageModal({ isOpen: false, typeId: null, typeName: "" })}>
        <SheetContent side="bottom" className="h-[70vh] flex flex-col p-0 rounded-t-2xl">
          <SheetHeader className="p-4 border-b shrink-0">
            <SheetTitle>🥤 {beverageModal.typeName}</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-2">
              {beverageProductsForModal.map(beverage => {
                const price = beverage.promotionalPrice ?? beverage.price;
                const hasPromo = beverage.promotionalPrice !== null;
                
                return (
                  <Card
                    key={beverage.id}
                    onClick={() => handleBeverageSelect(beverage)}
                    className="p-3 cursor-pointer active:scale-[0.98] transition-transform hover:border-primary/50 flex items-center gap-3"
                  >
                    {beverage.imageUrl && (
                      <img
                        src={beverage.imageUrl}
                        alt={beverage.name}
                        className="w-14 h-14 object-cover rounded-lg"
                        loading="lazy"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{beverage.name}</p>
                      {beverage.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{beverage.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-primary font-bold text-sm">{formatCurrency(price)}</p>
                        {hasPromo && (
                          <p className="text-xs text-muted-foreground line-through">
                            {formatCurrency(beverage.price)}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button size="icon" variant="outline" className="h-10 w-10 rounded-full shrink-0 touch-manipulation">
                      <Plus className="w-5 h-5" />
                    </Button>
                  </Card>
                );
              })}
              
              {beverageProductsForModal.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum produto disponível
                </p>
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Payment Modal */}
      <Sheet open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-0 rounded-t-2xl">
          <SheetHeader className="p-4 border-b shrink-0">
            <SheetTitle>Pagamento - Balcão</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-xl">
                <Label className="text-sm text-muted-foreground">Total do Pedido</Label>
                <p className="text-2xl font-bold text-primary">{formatCurrency(total)}</p>
              </div>
              
              <PDVPaymentSection
                paymentMethods={paymentMethods}
                totalAmount={total}
                payments={splitPayments}
                onPaymentsChange={setSplitPayments}
              />
            </div>
          </ScrollArea>
          
          <SheetFooter className="p-4 border-t flex-col gap-2 shrink-0 safe-area-pb">
            <Button variant="outline" className="w-full h-11" onClick={() => setIsPaymentOpen(false)}>
              Cancelar
            </Button>
            <Button 
              className="w-full h-12 text-base touch-manipulation"
              onClick={handleSaveOrder} 
              disabled={isSaving || splitPayments.reduce((sum, p) => sum + p.amount, 0) < total}
            >
              {isSaving ? "Salvando..." : "Finalizar Pedido"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
