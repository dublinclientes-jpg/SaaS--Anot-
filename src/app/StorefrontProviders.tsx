/**
 * StorefrontProviders — Cart + StoreStatus contexts.
 * Only wraps storefront routes to avoid loading cart/store-status
 * logic on dashboard and landing pages.
 */
import React, { Suspense } from "react";
import { CartProvider } from "@/contexts/CartContext";
import { StoreStatusProvider } from "@/contexts/StoreStatusContext";
import StorefrontSkeleton from "@/components/storefront/StorefrontSkeleton";

export function StorefrontProviders({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <StoreStatusProvider>
        <Suspense fallback={<StorefrontSkeleton />}>
          {children}
        </Suspense>
      </StoreStatusProvider>
    </CartProvider>
  );
}
