import { useParams } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/shared/lib/formatters";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import CartItem from "@/components/cart/CartItem";
import EmptyCart from "@/components/cart/EmptyCart";
import { useSafeNavigate } from "@/shared/hooks/useSafeNavigate";

export default function CartPage() {
  const { slug } = useParams<{ slug: string }>();
  const { navigate, safeGoBack } = useSafeNavigate();
  const {
    cart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
    serviceType,
    clearIncompleteOrder,
    updateIncompleteOrder
  } = useCart();

  // Fetch store for delivery areas
  const { data: store } = useQuery({
    queryKey: ["store-cart", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_public_stores")
        .select("id, min_order_value")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Fetch delivery areas to get fee
  const { data: deliveryAreas } = useQuery({
    queryKey: ["delivery-areas-cart", store?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_areas")
        .select("*")
        .eq("store_id", store!.id)
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
    enabled: !!store?.id,
  });

  const handleCheckout = async () => {
    clearIncompleteOrder(); // Garante um fluxo limpo

    const baseOrderData = {
      cart,
      serviceType,
      totalPrice,
    };

    if (serviceType === 'delivery') {
      const savedUserData = localStorage.getItem('checkoutData');
      if (savedUserData) {
        try {
          const parsedData = JSON.parse(savedUserData);
          if (parsedData.address && parsedData.address.neighborhood) {
            // Dados salvos existem, busca a taxa
            const matchingArea = deliveryAreas?.find(
              (area) => area.name.toLowerCase() === parsedData.address.neighborhood.toLowerCase()
            );
            const deliveryFee = matchingArea?.fee || 0;

            updateIncompleteOrder({
              ...baseOrderData,
              deliveryFee,
              finalTotal: totalPrice + deliveryFee,
              customerName: parsedData.customerName,
              customerPhone: parsedData.customerPhone,
              address: parsedData.address,
            });
            navigate(`/cardapio/${slug}/finalizar/endereco`);
            return;
          }
        } catch (e) {
          console.error("Erro nos dados salvos, limpando.", e);
          localStorage.removeItem('checkoutData');
        }
      }

      // Se não houver dados válidos, continua para a seleção de bairro
      updateIncompleteOrder({
        ...baseOrderData,
        deliveryFee: 0,
        finalTotal: totalPrice,
      });
      navigate(`/cardapio/${slug}/finalizar`);

    } else {
      // Para outros tipos de serviço (Retirar, Consumir no Local)
      updateIncompleteOrder({
        ...baseOrderData,
        deliveryFee: 0,
        finalTotal: totalPrice,
      });
      navigate(`/cardapio/${slug}/finalizar/endereco`);
    }
  };

  const handleAddMoreItems = () => {
    navigate(`/cardapio/${slug}`);
  };

  const handleSelectDrink = () => {
    navigate(`/cardapio/${slug}`, { state: { selectCategory: 'bebidas' } });
  };

  if (cart.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="min-h-screen bg-muted font-storefront antialiased">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => safeGoBack(`/cardapio/${slug}`)}
            className="rounded-lg w-8 h-8"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="text-center -mt-6">
            <h1 className="text-xl font-bold text-foreground">Seu Pedido</h1>
            <p className="text-sm text-muted-foreground">
              {totalItems} {totalItems === 1 ? 'item' : 'itens'}
            </p>
          </div>
        </div>
      </div>

      {/* Cart Items */}
      <div className="max-w-2xl mx-auto pb-48">
        <div className="p-4 space-y-4">
          <AnimatePresence mode="popLayout">
            {cart.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ delay: index * 0.05 }}
              >
                <CartItem
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeFromCart}
                />
              </motion.div>
            ))}
          </AnimatePresence>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Button
              variant="outline"
              onClick={handleAddMoreItems}
              className="w-full h-12 border-dashed border-2 text-muted-foreground hover:text-foreground"
            >
              <PlusCircle className="w-5 h-5 mr-2" />
              Adicionar mais itens
            </Button>
          </motion.div>
        </div>

        {/* Drink Suggestion */}
        {!cart.some(item => item.category === 'bebidas') && (
          <div className="mx-4 p-4 rounded-2xl bg-accent/50 border border-accent">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🥤</span>
              <h3 className="font-semibold text-foreground">Que tal uma bebida?</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Complete seu pedido com uma bebida gelada!
            </p>
            <Button
              onClick={handleSelectDrink}
              size="sm"
              className="w-full rounded-lg h-8 text-xs"
            >
              Escolher Bebida
            </Button>
          </div>
        )}

        {/* Order Summary */}
        <div className="m-4 p-4 bg-card rounded-xl border border-border">
          <div className="space-y-2">
            <div className="flex justify-between text-foreground">
              <span>Subtotal</span>
              <span>{formatCurrency(totalPrice)}</span>
            </div>

            {serviceType === 'delivery' && (
              <div className="flex justify-between text-muted-foreground text-sm">
                <span>Taxa de entrega</span>
                <span>A calcular</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Checkout Button */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-8 safe-bottom">
        <div className="max-w-2xl mx-auto">
          <Button
            onClick={handleCheckout}
            className="w-full h-14 rounded-2xl text-lg font-semibold shadow-lg"
          >
            <div className="flex items-center justify-between w-full px-2">
              <div className="text-left">
                <span className="text-xs opacity-80 block">Total</span>
                <span className="font-bold">{formatCurrency(totalPrice)}</span>
              </div>
              <span>Finalizar Pedido</span>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
}
