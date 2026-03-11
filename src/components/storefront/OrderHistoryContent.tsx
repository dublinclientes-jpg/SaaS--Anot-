// Order History Content - Compact Apple-style
import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, ShoppingBag, 
  ChevronRight, Package, X, RefreshCw, Plus, Star, Gift
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useCart, CartItem } from "@/contexts/CartContext";
import { PostOrderReviewModal } from "@/components/storefront/PostOrderReviewModal";
import anotoMascot from "@/assets/anoto-mascot.png";

interface OrderItem {
  id?: string;
  product_id?: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
  image_url?: string;
  size?: string;
  flavors?: Array<{
    name: string;
    ingredients?: string;
    isPremium?: boolean;
    surcharge?: number;
    price?: number;
  }>;
  extras?: {
    border?: { id: string; name: string; price: number } | null;
    toppings?: Array<{ id: string; name: string; price: number }>;
    specialSurcharges?: string[];
  };
  unit_base_price?: number;
}

interface Order {
  id: string;
  order_number: number;
  items: OrderItem[];
  total: number;
  order_type: string;
  status: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
}

interface LoyaltyInfo {
  pointsEarned: number;
  totalPoints: number;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pendente", color: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400" },
  confirmed: { label: "Confirmado", color: "bg-blue-500/15 text-blue-700 dark:text-blue-400" },
  preparing: { label: "Preparando", color: "bg-orange-500/15 text-orange-700 dark:text-orange-400" },
  ready: { label: "Pronto", color: "bg-green-500/15 text-green-700 dark:text-green-400" },
  delivering: { label: "Em entrega", color: "bg-purple-500/15 text-purple-700 dark:text-purple-400" },
  completed: { label: "Concluído", color: "bg-muted text-muted-foreground" },
  canceled: { label: "Cancelado", color: "bg-destructive/15 text-destructive" },
  delivered: { label: "Entregue", color: "bg-green-500/15 text-green-700 dark:text-green-400" },
};

interface OrderHistoryContentProps {
  storeId: string;
  storeName?: string;
}

const STORAGE_KEY = "anoto_customer_phone";

const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, "").slice(0, 11);
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
};

export default function OrderHistoryContent({ storeId, storeName }: OrderHistoryContentProps) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { clearCart, addToCart, clearIncompleteOrder } = useCart();
  const [phone, setPhone] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? formatPhone(saved) : "";
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<Order | null>(null);
  const [loyaltyInfo, setLoyaltyInfo] = useState<LoyaltyInfo | null>(null);
  const [hasReviewed, setHasReviewed] = useState(false);

  // Auto-search on mount if phone is saved
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.length >= 10) {
      setPhone(formatPhone(saved));
      searchOrders(saved);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  const searchOrders = async (cleanPhone: string) => {
    setLoading(true);
    setSearched(true);
    try {
      // Use secure RPC that requires both store_id + phone (prevents data leakage)
      const { data, error } = await supabase
        .rpc("get_customer_orders", {
          p_store_id: storeId,
          p_customer_phone: cleanPhone,
        });

      if (error) throw error;
      setOrders((data || []).map((o: any) => ({
        ...o,
        items: (o.items as unknown as OrderItem[]) || []
      })));
    } catch (error) {
      console.error("Error searching orders:", error);
      toast.error("Erro ao buscar pedidos");
    } finally {
      setLoading(false);
    }
  };

  // Check loyalty points
  useEffect(() => {
    const checkLoyaltyPoints = async () => {
      const cleanPhone = phone.replace(/\D/g, "");
      if (cleanPhone.length >= 10 && orders.length > 0) {
        try {
          const { data: settings } = await supabase
            .from("loyalty_settings")
            .select("is_enabled")
            .eq("store_id", storeId)
            .eq("is_enabled", true)
            .maybeSingle();
          if (!settings) return;

          const { data: pointsData } = await supabase
            .from("customer_points")
            .select("total_points, lifetime_points")
            .eq("store_id", storeId)
            .eq("customer_phone", cleanPhone)
            .maybeSingle();

          if (pointsData) {
            setLoyaltyInfo({
              pointsEarned: pointsData.lifetime_points || 0,
              totalPoints: pointsData.total_points || 0,
            });
          }
        } catch (error) {
          console.error("Error checking loyalty:", error);
        }
      }
    };
    checkLoyaltyPoints();
  }, [orders, phone, storeId]);

  // Check if customer has reviewed
  useEffect(() => {
    const checkReview = async () => {
      const cleanPhone = phone.replace(/\D/g, "");
      if (cleanPhone.length >= 10) {
        const { data } = await supabase
          .from("reviews")
          .select("id")
          .eq("store_id", storeId)
          .eq("customer_phone", cleanPhone)
          .limit(1);
        setHasReviewed((data?.length || 0) > 0);
      }
    };
    if (searched) checkReview();
  }, [searched, phone, storeId]);

  const handleReorder = (order: Order, e: React.MouseEvent, replaceCart: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setReorderingId(order.id);
    try {
      if (replaceCart) { clearCart(); clearIncompleteOrder(); }
      order.items.forEach((item, index) => {
        const cartItem: CartItem = {
          id: item.id || `reorder_${order.order_number}_${index}_${Date.now()}`,
          product_id: item.product_id,
          name: item.name, price: item.price, quantity: item.quantity,
          category: item.category || "geral", description: item.description,
          image_url: item.image_url, size: item.size,
          flavors: item.flavors, extras: item.extras,
          unit_base_price: item.unit_base_price,
        };
        for (let i = 0; i < item.quantity; i++) {
          addToCart({ ...cartItem, id: `reorder_${order.order_number}_${index}_${i}_${Date.now()}`, quantity: 1 });
        }
      });
      toast.success(replaceCart ? "Carrinho atualizado!" : "Itens adicionados!");
      setTimeout(() => navigate(`/cardapio/${slug}/carrinho`), 300);
    } catch (error) {
      console.error("Erro ao repetir pedido:", error);
      toast.error("Erro ao adicionar itens");
    } finally {
      setReorderingId(null);
    }
  };

  const handleSearch = async () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      toast.error("Digite um telefone válido");
      return;
    }
    localStorage.setItem(STORAGE_KEY, cleanPhone);
    searchOrders(cleanPhone);
  };

  const handleOpenReview = (order: Order) => {
    setSelectedOrderForReview(order);
    setShowReviewModal(true);
  };

  const orderTypeIcon = (type: string) => {
    if (type === "delivery") return "🛵";
    if (type === "pickup") return "🏪";
    return "🍽️";
  };

  return (
    <div className="space-y-4">
      {/* Compact Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="(00) 00000-0000"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9 h-10 text-sm"
            inputMode="tel"
          />
          {localStorage.getItem(STORAGE_KEY) && phone && (
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(STORAGE_KEY);
                setPhone(""); setOrders([]); setSearched(false); setLoyaltyInfo(null);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <Button onClick={handleSearch} disabled={loading} size="sm" className="h-10 px-4">
          Buscar
        </Button>
      </div>

      {/* Loyalty & Review - compact inline */}
      {loyaltyInfo && loyaltyInfo.totalPoints > 0 && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex items-center gap-3 bg-muted/50 rounded-xl px-3 py-2.5"
        >
          <Gift className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-sm font-medium">{loyaltyInfo.totalPoints} pontos</span>
          <span className="text-xs text-muted-foreground">acumulados</span>
        </motion.div>
      )}

      {searched && orders.length > 0 && !hasReviewed && (
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          onClick={() => {
            const o = orders.find(o => o.status === "completed") || orders[0];
            if (o) handleOpenReview(o);
          }}
          className="flex items-center gap-3 w-full bg-muted/50 rounded-xl px-3 py-2.5 text-left hover:bg-muted/80 transition-colors"
        >
          <Star className="w-4 h-4 text-purple-500 shrink-0" />
          <span className="text-sm font-medium">Avalie sua experiência</span>
          <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
        </motion.button>
      )}

      {/* Results */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : searched && orders.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-10"
        >
          <motion.img
            src={anotoMascot}
            alt="Nenhum pedido"
            className="w-20 h-20 mx-auto mb-3 object-contain opacity-60"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <p className="text-sm font-medium text-muted-foreground">Nenhum pedido encontrado</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Verifique o telefone digitado</p>
        </motion.div>
      ) : orders.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground px-1 flex items-center gap-1.5">
            <Package className="w-3 h-3" />
            {orders.length} pedido{orders.length > 1 ? "s" : ""}
          </p>
          
          <AnimatePresence>
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <div className="bg-muted/30 rounded-xl p-3 hover:bg-muted/50 transition-colors">
                  {/* Top row: number + status + price */}
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">{orderTypeIcon(order.order_type)}</span>
                      <span className="font-semibold text-sm">#{order.order_number}</span>
                      <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 font-medium border-0 ${statusConfig[order.status]?.color || ""}`}>
                        {statusConfig[order.status]?.label || order.status}
                      </Badge>
                    </div>
                    <span className="font-semibold text-sm">R$ {order.total.toFixed(2)}</span>
                  </div>

                  {/* Items summary */}
                  <p className="text-xs text-muted-foreground line-clamp-1 mb-1.5">
                    {order.items.map((item, i) => `${item.quantity}x ${item.name}`).join(", ")}
                  </p>

                  {/* Bottom row: date + actions */}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground/70">
                      {format(new Date(order.created_at), "dd MMM yyyy, HH:mm", { locale: ptBR })}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-3 text-xs gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
                        onClick={(e) => handleReorder(order, e, true)}
                        disabled={reorderingId === order.id}
                      >
                        <RefreshCw className="w-3 h-3" />
                        Refazer pedido
                      </Button>
                    </div>
                  </div>

                  {/* Review link for completed orders */}
                  {order.status === "completed" && !hasReviewed && (
                    <button
                      onClick={() => handleOpenReview(order)}
                      className="text-[11px] text-purple-500 hover:underline mt-1 flex items-center gap-1"
                    >
                      <Star className="w-3 h-3" /> Avaliar
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : null}

      {/* Review Modal */}
      {selectedOrderForReview && (
        <PostOrderReviewModal
          isOpen={showReviewModal}
          onClose={() => { setShowReviewModal(false); setSelectedOrderForReview(null); }}
          storeId={storeId}
          storeName={storeName || ""}
          customerName={selectedOrderForReview.customer_name}
          customerPhone={selectedOrderForReview.customer_phone}
          orderNumber={selectedOrderForReview.order_number}
          onReviewSubmitted={() => setHasReviewed(true)}
        />
      )}
    </div>
  );
}
