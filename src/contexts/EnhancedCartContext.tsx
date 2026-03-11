/**
 * Enhanced Cart Context — Zustand-powered cart state for the storefront.
 * 
 * Provides:
 * - CartProvider: initializes the store with the current storefront slug
 * - useCart: backward-compatible hook returning all cart state + actions
 */
import React, { useEffect } from 'react';
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// ============ Types ============

export type ServiceType = 'delivery' | 'pickup' | 'dine_in';

export interface CartItem {
  id: string;
  product_id?: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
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
    additionals?: Array<{ id: string; name: string; price: number; quantity: number }>;
  };
  unit_base_price?: number;
}

export interface Address {
  neighborhood?: string;
  street?: string;
  number?: string;
  complement?: string;
  reference?: string;
}

export interface AppliedCoupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  discountAmount: number;
}

export interface DeliveryAreaInfo {
  id: string;
  name: string;
  fee: number;
  min_order_value: number;
  estimated_time: number;
}

export interface IncompleteOrder {
  cart?: CartItem[];
  serviceType?: ServiceType;
  totalPrice?: number;
  deliveryFee?: number;
  finalTotal?: number;
  customerName?: string;
  customerPhone?: string;
  customerCpf?: string;
  address?: Address;
  tableNumber?: string;
  paymentMethod?: string;
  changeAmount?: number;
  observations?: string;
  coupon?: AppliedCoupon | null;
  deliveryArea?: DeliveryAreaInfo;
}

// ============ Persistence Helpers ============

function getCartKey(slug: string | null): string {
  return slug ? `cart_${slug}` : 'cart';
}

function getIncompleteOrderKey(slug: string | null): string {
  return slug ? `incompleteOrder_${slug}` : 'incompleteOrder';
}

function saveCartToStorage(cart: CartItem[], slug: string | null) {
  try {
    localStorage.setItem(getCartKey(slug), JSON.stringify(cart));
  } catch (e) {
    console.error('Erro ao salvar carrinho:', e);
  }
}

// ============ Stock Validation ============

async function checkProductStock(
  productId: string,
  requestedQty: number
): Promise<{ valid: boolean; available: number; name: string }> {
  if (
    productId.startsWith('primary-option-') ||
    productId.startsWith('standard-size-') ||
    productId.startsWith('pizza-')
  ) {
    return { valid: true, available: 999, name: '' };
  }

  if (productId.startsWith('inv-')) {
    const realId = productId.replace('inv-', '');
    const { data } = await supabase
      .from('inventory_products')
      .select('stock_quantity, name')
      .eq('id', realId)
      .maybeSingle();

    if (!data) return { valid: true, available: 999, name: '' };
    const available = data.stock_quantity || 0;
    return { valid: requestedQty <= available, available, name: data.name };
  }

  const { data } = await supabase
    .from('products')
    .select('has_stock_control, stock_quantity, name')
    .eq('id', productId)
    .maybeSingle();

  if (!data || !data.has_stock_control) {
    return { valid: true, available: 999, name: '' };
  }

  const available = data.stock_quantity || 0;
  return { valid: requestedQty <= available, available, name: data.name };
}

// ============ Store Definition ============

interface CartState {
  cart: CartItem[];
  serviceType: ServiceType | null;
  isCartLoaded: boolean;
  incompleteOrder: IncompleteOrder | null;
  isCartDrawerOpen: boolean;
  _storeSlug: string | null;

  _initialize: (slug: string | null) => void;

  addToCart: (product: CartItem) => Promise<boolean>;
  updateQuantity: (productId: string, newQuantity: number) => Promise<boolean>;
  updateCartItem: (updatedItem: CartItem) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  setServiceType: (type: ServiceType) => void;
  updateIncompleteOrder: (data: Partial<IncompleteOrder>) => void;
  clearIncompleteOrder: () => void;
  validateCartStock: () => Promise<{ valid: boolean; invalidItems: string[] }>;

  openCartDrawer: () => void;
  closeCartDrawer: () => void;
}

const useCartStore = create<CartState>()(
  subscribeWithSelector((set, get) => ({
    cart: [],
    serviceType: null,
    isCartLoaded: false,
    incompleteOrder: null,
    isCartDrawerOpen: false,
    _storeSlug: null,

    _initialize: (slug) => {
      try {
        const savedCart = localStorage.getItem(getCartKey(slug));
        const cart = savedCart ? JSON.parse(savedCart) : [];
        const savedIncomplete = localStorage.getItem(getIncompleteOrderKey(slug));
        const incompleteOrder = savedIncomplete ? JSON.parse(savedIncomplete) : null;
        const savedService = localStorage.getItem('selectedService') as ServiceType | null;

        set({
          cart: Array.isArray(cart) ? cart : [],
          incompleteOrder,
          serviceType: savedService || 'delivery',
          isCartLoaded: true,
          _storeSlug: slug,
        });
      } catch (e) {
        console.error('Erro ao carregar carrinho:', e);
        set({
          cart: [],
          incompleteOrder: null,
          serviceType: 'delivery',
          isCartLoaded: true,
          _storeSlug: slug,
        });
      }
    },

    addToCart: async (product) => {
      try {
        if (!product?.name || typeof product.price !== 'number') {
          console.error('Produto inválido:', product);
          return false;
        }

        const productId = product.product_id || product.id;
        const { cart, _storeSlug } = get();
        const existingItem = cart.find((item) => item.id === product.id);
        const currentQty = existingItem?.quantity || 0;
        const addQty = product.quantity || 1;
        const newTotalQty = currentQty + addQty;

        const stockCheck = await checkProductStock(productId, newTotalQty);
        if (!stockCheck.valid) {
          toast.error(
            stockCheck.available === 0
              ? `"${stockCheck.name || product.name}" está esgotado`
              : `Apenas ${stockCheck.available} unidade(s) disponível(is) de "${stockCheck.name || product.name}"`
          );
          return false;
        }

        set((state) => {
          if (
            product.category === 'pizzas' ||
            product.flavors?.length ||
            product.extras?.border ||
            product.extras?.additionals?.length
          ) {
            const uniqueId = `${product.id}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
            return { cart: [...state.cart, { ...product, id: uniqueId, quantity: addQty }] };
          }

          const existingIndex = state.cart.findIndex((item) => {
            const itemPid = item.product_id || item.id;
            const newPid = product.product_id || product.id;
            return itemPid === newPid;
          });

          if (existingIndex >= 0) {
            const updatedCart = [...state.cart];
            updatedCart[existingIndex] = {
              ...updatedCart[existingIndex],
              quantity: updatedCart[existingIndex].quantity + addQty,
            };
            return { cart: updatedCart };
          }

          return { cart: [...state.cart, { ...product, quantity: addQty }] };
        });

        saveCartToStorage(get().cart, _storeSlug);
        return true;
      } catch (error) {
        console.error('Erro ao adicionar ao carrinho:', error);
        return false;
      }
    },

    updateQuantity: async (productId, newQuantity) => {
      try {
        const { _storeSlug } = get();
        if (newQuantity <= 0) {
          set((state) => ({ cart: state.cart.filter((item) => item.id !== productId) }));
          saveCartToStorage(get().cart, _storeSlug);
          return true;
        }

        const item = get().cart.find((i) => i.id === productId);
        if (!item) return false;

        const realProductId = item.product_id || item.id;
        const stockCheck = await checkProductStock(realProductId, newQuantity);
        if (!stockCheck.valid) {
          toast.error(
            `Apenas ${stockCheck.available} unidade(s) disponível(is) de "${stockCheck.name || item.name}"`
          );
          return false;
        }

        set((state) => ({
          cart: state.cart.map((i) =>
            i.id === productId ? { ...i, quantity: newQuantity } : i
          ),
        }));
        saveCartToStorage(get().cart, _storeSlug);
        return true;
      } catch (error) {
        console.error('Erro ao atualizar quantidade:', error);
        return false;
      }
    },

    updateCartItem: (updatedItem) => {
      set((state) => ({
        cart: state.cart.map((item) =>
          item.id === updatedItem.id ? updatedItem : item
        ),
      }));
      saveCartToStorage(get().cart, get()._storeSlug);
    },

    removeFromCart: (productId) => {
      set((state) => ({ cart: state.cart.filter((item) => item.id !== productId) }));
      saveCartToStorage(get().cart, get()._storeSlug);
    },

    clearCart: () => {
      const slug = get()._storeSlug;
      set({ cart: [] });
      try { localStorage.removeItem(getCartKey(slug)); } catch {}
    },

    setServiceType: (type) => {
      set({ serviceType: type });
      try { localStorage.setItem('selectedService', type); } catch {}
    },

    updateIncompleteOrder: (data) => {
      set((state) => {
        const newOrder = { ...(state.incompleteOrder || {}), ...data };
        try {
          localStorage.setItem(getIncompleteOrderKey(state._storeSlug), JSON.stringify(newOrder));
        } catch {}
        return { incompleteOrder: newOrder };
      });
    },

    clearIncompleteOrder: () => {
      const slug = get()._storeSlug;
      set({ incompleteOrder: null });
      try { localStorage.removeItem(getIncompleteOrderKey(slug)); } catch {}
    },

    validateCartStock: async () => {
      const { cart } = get();
      const invalidItems: string[] = [];
      for (const item of cart) {
        const productId = item.product_id || item.id;
        const stockCheck = await checkProductStock(productId, item.quantity);
        if (!stockCheck.valid) invalidItems.push(item.name);
      }
      if (invalidItems.length > 0) {
        toast.error(`Estoque insuficiente para: ${invalidItems.join(', ')}`);
      }
      return { valid: invalidItems.length === 0, invalidItems };
    },

    openCartDrawer: () => set({ isCartDrawerOpen: true }),
    closeCartDrawer: () => set({ isCartDrawerOpen: false }),
  }))
);

// ============ URL Helpers ============

function getStoreSlugFromUrl(): string | null {
  const path = window.location.pathname;
  const match = path.match(/\/cardapio\/([^\/]+)/);
  return match ? match[1] : null;
}

// ============ Provider ============

export function CartProvider({ children }: { children: React.ReactNode }) {
  const initialize = useCartStore((s) => s._initialize);

  useEffect(() => {
    const updateSlug = () => {
      const slug = getStoreSlugFromUrl();
      if (slug !== null || window.location.pathname.includes('/cardapio/')) {
        initialize(slug);
      } else {
        initialize(null);
      }
    };

    updateSlug();
    window.addEventListener('popstate', updateSlug);
    return () => window.removeEventListener('popstate', updateSlug);
  }, [initialize]);

  return <>{children}</>;
}

// ============ Hook ============

export function useCart() {
  const state = useCartStore(
    useShallow((s) => ({
      cart: s.cart,
      addToCart: s.addToCart,
      updateQuantity: s.updateQuantity,
      updateCartItem: s.updateCartItem,
      removeFromCart: s.removeFromCart,
      clearCart: s.clearCart,
      serviceType: s.serviceType,
      setServiceType: s.setServiceType,
      isCartLoaded: s.isCartLoaded,
      incompleteOrder: s.incompleteOrder,
      updateIncompleteOrder: s.updateIncompleteOrder,
      clearIncompleteOrder: s.clearIncompleteOrder,
      validateCartStock: s.validateCartStock,
      isCartDrawerOpen: s.isCartDrawerOpen,
      openCartDrawer: s.openCartDrawer,
      closeCartDrawer: s.closeCartDrawer,
    }))
  );

  const totalItems = state.cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const totalPrice = state.cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);

  return { ...state, totalItems, totalPrice };
}
