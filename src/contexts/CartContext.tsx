/**
 * Cart Context — barrel file.
 * 
 * Re-exports from EnhancedCartContext which contains the actual implementation.
 * This file exists so all consumers import from a single canonical path.
 * Do NOT add logic here — all cart logic lives in EnhancedCartContext.
 */
export { 
  CartProvider, 
  useCart, 
  type CartItem, 
  type ServiceType, 
  type Address, 
  type AppliedCoupon, 
  type DeliveryAreaInfo, 
  type IncompleteOrder 
} from './EnhancedCartContext';
