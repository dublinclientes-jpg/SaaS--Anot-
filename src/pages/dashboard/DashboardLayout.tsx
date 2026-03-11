// Dashboard Layout - Anotô SaaS - React Query optimized
import { useEffect, useState, useCallback, Suspense } from "react";
import { Outlet, useNavigate, Link, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { PageTransition } from "@/components/admin/PageTransition";

import { FixedQuickActions } from "@/components/admin/FixedQuickActions";
import { DashboardBottomNav } from "@/components/admin/DashboardBottomNav";
import { MobileMoreDrawer } from "@/components/admin/MobileMoreDrawer";
import { preloadDashboardRoutes } from "@/shared/lib/navigationConfig";
import { useStockNotifications } from "@/modules/orders/hooks/useStockNotifications";
import { usePendingOrdersCount } from "@/modules/orders/hooks/usePendingOrdersCount";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { useStaffAuth, canAccessRoute, getDefaultRouteForRole } from "@/modules/auth/hooks/useStaffAuth";
import { SubscriptionBlockOverlay } from "@/components/admin/SubscriptionBlockOverlay";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useStaffSessionVerifier } from "@/modules/auth/hooks/useStaffSessionVerifier";
import MobilePreviewFrame from "@/components/admin/MobilePreviewFrame";
import { useDashboardStore, type DashboardStore } from "@/modules/dashboard/hooks/useDashboardStore";
import { useQueryClient } from "@tanstack/react-query";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { isSuperAdmin, user, profile: authProfile } = useAuth();
  const { isStaffLoggedIn, role, logout: staffLogout, loading: staffLoading } = useStaffAuth();
  
  // Server-side staff session verification (checks role integrity every 5min)
  useStaffSessionVerifier();

  // ===== React Query: single cached request for store + subscription =====
  const { data, isLoading } = useDashboardStore();
  const store = data?.store ?? null;
  const subscription = data?.subscription ?? null;
  const loading = isLoading;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCloseStoreDialog, setShowCloseStoreDialog] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [sidebarColorPreview, setSidebarColorPreview] = useState<string | null>(null);

  // Redirect if no user / no store after loading
  useEffect(() => {
    if (loading || staffLoading) return;
    if (!store && !isStaffLoggedIn) {
      if (!user) { navigate("/"); return; }
      if (!authProfile?.store_id) { navigate("/dashboard/onboarding"); return; }
    }
  }, [loading, staffLoading, store, user, authProfile, isStaffLoggedIn, navigate]);

  // Check route access for staff
  useEffect(() => {
    if (loading || staffLoading) return;
    if (isStaffLoggedIn && role && store) {
      const hasAccess = canAccessRoute(location.pathname, role);
      if (!hasAccess) {
        const defaultRoute = getDefaultRouteForRole(role);
        toast.error("Acesso não autorizado");
        navigate(defaultRoute, { replace: true });
      }
    }
  }, [location.pathname, isStaffLoggedIn, role, loading, staffLoading, navigate, store]);

  // Stock notifications
  useStockNotifications({ storeId: store?.id ?? null });

  // Pending orders count
  const pendingOrdersCount = usePendingOrdersCount(store?.id ?? null);

  // Real-time store updates — patch the React Query cache directly
  useEffect(() => {
    if (!store?.id) return;
    const channel = supabase
      .channel('store-updates')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'stores',
        filter: `id=eq.${store.id}`
      }, (payload) => {
        queryClient.setQueryData(["dashboard-store"], (old: any) => {
          if (!old) return old;
          return { ...old, store: { ...old.store, ...payload.new } };
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [store?.id, queryClient]);

  // Keyboard shortcut for PDV
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'F8') { e.preventDefault(); navigate('/dashboard/pdv'); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  // Preload routes
  useEffect(() => { preloadDashboardRoutes(); }, []);

  // Helper to update store in cache
  const updateStoreInCache = useCallback((updates: Partial<DashboardStore>) => {
    queryClient.setQueryData(["dashboard-store"], (old: any) => {
      if (!old) return old;
      return { ...old, store: { ...old.store, ...updates } };
    });
  }, [queryClient]);

  const refreshStore = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-store"] });
  }, [queryClient]);

  const handleLogout = async () => {
    if (isStaffLoggedIn) {
      staffLogout();
    } else {
      await supabase.auth.signOut();
      toast.success("Logout realizado!");
      navigate("/");
    }
  };

  const handleToggleStoreStatus = async (newStatus: boolean) => {
    if (!store) return;
    if (!newStatus) {
      setShowCloseStoreDialog(true);
      return;
    }
    await supabase.from("stores").update({ is_open_override: newStatus }).eq("id", store.id);
    updateStoreInCache({ is_open_override: newStatus });
    toast.success("Loja aberta!");
  };

  const confirmCloseStore = async () => {
    if (!store) return;
    await supabase.from("stores").update({ is_open_override: false }).eq("id", store.id);
    updateStoreInCache({ is_open_override: false });
    toast.success("Loja fechada!");
    setShowCloseStoreDialog(false);
  };

  if (loading || staffLoading) {
    return (
      <div className="min-h-screen bg-background flex">
        <div className="w-[16rem] border-r p-4 space-y-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-6 w-3/4 rounded" />
          <Skeleton className="h-6 w-1/2 rounded" />
          <Skeleton className="h-6 w-2/3 rounded" />
        </div>
        <div className="flex-1 p-5">
          <Skeleton className="h-5 w-40 mb-3" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  const isTrialExpired = subscription?.status === "trial" &&
    subscription?.trial_ends_at &&
    new Date(subscription.trial_ends_at) < new Date();

  const isSubscriptionInactive = subscription?.status === "canceled" ||
    subscription?.status === "unpaid" ||
    subscription?.status === "expired" ||
    subscription?.status === "past_due" ||
    isTrialExpired;

  const isOnSubscriptionPage = location.pathname === "/dashboard/subscription";

  if (isSubscriptionInactive && !isOnSubscriptionPage && !isStaffLoggedIn && !isSuperAdmin) {
    return (
      <SubscriptionBlockOverlay
        isTrialExpired={!!isTrialExpired}
        onGoToSubscription={() => navigate("/dashboard/subscription")}
        onLogout={handleLogout}
      />
    );
  }

  const showMobileNav = isMobile;

  return (
    <SidebarProvider defaultOpen>
      <div className={cn("h-screen flex w-full overflow-hidden", showMobileNav && "pb-16")}>
        {/* Sidebar - hidden on mobile (uses bottom nav) */}
        {!isMobile && (
          <AdminSidebar
            store={sidebarColorPreview ? { ...store!, sidebar_color: sidebarColorPreview } : store}
            pendingOrdersCount={pendingOrdersCount}
            onLogout={handleLogout}
            onToggleStoreStatus={handleToggleStoreStatus}
            onPreviewClick={() => setShowMobilePreview(prev => !prev)}
          />
        )}

        {/* Close store dialog */}
        <AlertDialog open={showCloseStoreDialog} onOpenChange={setShowCloseStoreDialog}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base">Fechar a loja?</AlertDialogTitle>
              <AlertDialogDescription className="text-xs">
                Ao fechar a loja, os clientes não poderão fazer novos pedidos até que você abra novamente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-8 text-xs">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmCloseStore}
                className="h-8 text-xs bg-destructive hover:bg-destructive/90"
              >
                Fechar loja
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Main Content */}
        <SidebarInset className="overflow-y-auto overflow-x-hidden">

          {/* Quick Actions */}
          {!isStaffLoggedIn && (
            <FixedQuickActions
              store={store}
              onStoreUpdate={(updates) => updateStoreInCache(updates)}
            />
          )}

          <div className={cn(
            "md:p-5 p-3",
            showMobileNav ? "pt-2 pb-24" : "pt-3",
          )}>
            {/* Subscription Warning */}
            {isSubscriptionInactive && location.pathname !== "/dashboard/subscription" && (
              <div className="mb-4 p-2.5 bg-destructive/10 border border-destructive/20 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-destructive text-[13px]">
                    {isTrialExpired ? "Período de teste expirou" : "Assinatura inativa"}
                  </p>
                  <p className="text-xs text-muted-foreground">Renove para continuar usando</p>
                </div>
                <Button asChild size="sm" variant="destructive" className="h-7 text-xs">
                  <Link to="/dashboard/subscription">Renovar</Link>
                </Button>
              </div>
            )}

            {/* Page Content */}
            <PageTransition key={location.pathname}>
              <Suspense fallback={<div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
                <Outlet context={{ store, subscription, refreshStore, setSidebarColorPreview }} />
              </Suspense>
            </PageTransition>
          </div>
        </SidebarInset>

        {/* Mobile Bottom Navigation */}
        {showMobileNav && (
          <DashboardBottomNav
            isStoreOpen={store?.is_open_override ?? false}
            pendingOrdersCount={pendingOrdersCount}
            sidebarColor={store?.sidebar_color ?? null}
            onMoreClick={() => setSidebarOpen(true)}
          />
        )}

        {/* Mobile More Drawer */}
        <MobileMoreDrawer
          open={sidebarOpen && isMobile}
          onClose={() => setSidebarOpen(false)}
          store={store}
          onLogout={handleLogout}
        />
      </div>

      {/* Floating Draggable Mobile Preview */}
      {showMobilePreview && store?.slug && (
        <MobilePreviewFrame
          slug={store.slug}
          onClose={() => setShowMobilePreview(false)}
        />
      )}
    </SidebarProvider>
  );
}
