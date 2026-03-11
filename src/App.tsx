/**
 * App.tsx — Router-only entry point (Anotô SaaS Modular Architecture)
 * All providers are in src/app/providers.tsx
 */
import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, useLocation, Outlet } from "react-router-dom";
import { Providers } from "@/app/providers";
import { StorefrontProviders } from "@/app/StorefrontProviders";
import StorefrontSkeleton from "@/components/storefront/StorefrontSkeleton";
import { useContentProtection } from "@/shared/hooks/useContentProtection";

// Lazy loaded — NotFound imports framer-motion, keep it out of main bundle
const NotFound = lazy(() => import("@/pages/NotFound"));

// Landing is heavy (hero, testimonials, pricing) — lazy load it
const Landing = lazy(() => import("@/pages/Landing"));

// Semi-eager loaded (frequently accessed)
const ExplorePage = lazy(() => import("@/pages/ExplorePage"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("@/pages/TermsOfUse"));
const FAQPage = lazy(() => import("@/pages/FAQPage"));

// Lazy loaded pages - Dashboard
const DashboardLayout = lazy(() => import("@/pages/dashboard/DashboardLayout"));
const DashboardHome = lazy(() => import("@/pages/dashboard/DashboardHome"));
const OnboardingWizard = lazy(() => import("@/pages/dashboard/OnboardingWizard"));
const OrdersPage = lazy(() => import("@/pages/dashboard/OrdersPage"));
const ComandaPanel = lazy(() => import("@/pages/dashboard/ComandaPanel"));
const TablesPage = lazy(() => import("@/pages/dashboard/TablesPage"));
const PDVPage = lazy(() => import("@/pages/dashboard/PDVPageNew"));
const PDVCheckoutPage = lazy(() => import("@/pages/dashboard/PDVCheckoutPage"));
const MenuManagerPage = lazy(() => import("@/pages/dashboard/MenuManagerPage"));

const UnifiedCategoryPage = lazy(() => import("@/pages/dashboard/UnifiedCategoryPage"));
const PizzaFlavorWizard = lazy(() => import("@/pages/dashboard/PizzaFlavorWizard"));
const PizzaFlavorsListPage = lazy(() => import("@/pages/dashboard/PizzaFlavorsListPage"));
const BeverageProductWizard = lazy(() => import("@/pages/dashboard/BeverageProductWizard"));
const BeveragesListPage = lazy(() => import("@/pages/dashboard/BeveragesListPage"));

const SettingsPage = lazy(() => import("@/pages/dashboard/SettingsPage"));
const SettingsGeneralPage = lazy(() => import("@/pages/dashboard/settings/SettingsGeneralPage"));
const SettingsOperationPage = lazy(() => import("@/pages/dashboard/settings/SettingsOperationPage"));
const SettingsDeliveryPage = lazy(() => import("@/pages/dashboard/settings/SettingsDeliveryPage"));
const SettingsContactPage = lazy(() => import("@/pages/dashboard/settings/SettingsContactPage"));
const SettingsCustomizePage = lazy(() => import("@/pages/dashboard/settings/SettingsCustomizePage"));
const SettingsPrintingPage = lazy(() => import("@/pages/dashboard/settings/SettingsPrintingPage"));
const SettingsProfilePage = lazy(() => import("@/pages/dashboard/settings/SettingsProfilePage"));
const AnalyticsPage = lazy(() => import("@/pages/dashboard/AnalyticsPage"));
const CustomerAnalyticsPage = lazy(() => import("@/pages/dashboard/CustomerAnalyticsPage"));
const FinancialPage = lazy(() => import("@/pages/dashboard/FinancialPage"));
const CustomersPage = lazy(() => import("@/pages/dashboard/CustomersPage"));
const InventoryPage = lazy(() => import("@/pages/dashboard/InventoryPage"));
const IntegrationsHubPage = lazy(() => import("@/pages/dashboard/IntegrationsHubPage"));
const SubscriptionPage = lazy(() => import("@/pages/dashboard/SubscriptionPage"));
const StaffManagementPage = lazy(() => import("@/pages/dashboard/StaffManagementPage"));
const AuditLogsPage = lazy(() => import("@/pages/dashboard/AuditLogsPage"));
const StaffLoginPage = lazy(() => import("@/pages/StaffLoginPage"));
const WaiterOrdersPage = lazy(() => import("@/pages/dashboard/WaiterOrdersPage"));
const WaiterPOSPage = lazy(() => import("@/pages/dashboard/WaiterPOSPage"));

// Super Admin Pages
const SuperAdminLayout = lazy(() => import("@/pages/superadmin/SuperAdminLayout"));
const SuperAdminDashboard = lazy(() => import("@/pages/superadmin/SuperAdminDashboard"));
const SuperAdminStores = lazy(() => import("@/pages/superadmin/SuperAdminStores"));
const SuperAdminUsers = lazy(() => import("@/pages/superadmin/SuperAdminUsers"));
const SuperAdminUsage = lazy(() => import("@/pages/superadmin/SuperAdminUsage"));
const SuperAdminActivity = lazy(() => import("@/pages/superadmin/SuperAdminActivity"));
const SuperAdminSettings = lazy(() => import("@/pages/superadmin/SuperAdminSettings"));
const StaffProfilePage = lazy(() => import("@/pages/dashboard/StaffProfilePage"));

// Storefront Pages
const StorefrontPage = lazy(() => import("@/pages/storefront/StorefrontPage"));
const CartPage = lazy(() => import("@/pages/storefront/CartPage"));
const OrderTrackingPage = lazy(() => import("@/pages/storefront/OrderTrackingPage"));
const OrderHistoryPage = lazy(() => import("@/pages/storefront/OrderHistoryPage"));
const ReviewsPage = lazy(() => import("@/pages/storefront/ReviewsPage"));
const PromotionsPage = lazy(() => import("@/pages/storefront/PromotionsPage"));
const LoyaltyPage = lazy(() => import("@/pages/storefront/LoyaltyPage"));
const CheckoutService = lazy(() => import("@/pages/CheckoutService"));
const CheckoutAddress = lazy(() => import("@/pages/CheckoutAddress"));
const CheckoutPayment = lazy(() => import("@/pages/CheckoutPayment"));
const CheckoutSummary = lazy(() => import("@/pages/CheckoutSummary"));

function AnimatedRoutes() {
  const location = useLocation();
  useContentProtection();

  const suspenseFallback = location.pathname.startsWith("/cardapio/")
    ? <StorefrontSkeleton />
    : null;

  return (
    <Suspense fallback={suspenseFallback}>
      <Routes location={location}>
        {/* Public Pages */}
        <Route path="/" element={<Landing />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/privacidade" element={<PrivacyPolicy />} />
        <Route path="/termos" element={<TermsOfUse />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/funcionario" element={<StaffLoginPage />} />

        {/* Super Admin Routes */}
        <Route path="/superadmin" element={<SuperAdminLayout />}>
          <Route index element={<SuperAdminDashboard />} />
          <Route path="stores" element={<SuperAdminStores />} />
          <Route path="users" element={<SuperAdminUsers />} />
          <Route path="usage" element={<SuperAdminUsage />} />
          <Route path="activity" element={<SuperAdminActivity />} />
          <Route path="settings" element={<SuperAdminSettings />} />
        </Route>

        {/* Dashboard Fullscreen Pages (editors without sidebar) */}
        <Route path="/dashboard/onboarding" element={<OnboardingWizard />} />
        <Route path="/dashboard/category/new" element={<UnifiedCategoryPage />} />
        <Route path="/dashboard/category/edit" element={<UnifiedCategoryPage />} />
        <Route path="/dashboard/pizza-flavor/new" element={<PizzaFlavorWizard />} />
        <Route path="/dashboard/pizza-flavor/edit" element={<PizzaFlavorWizard />} />
        <Route path="/dashboard/pizza-flavors" element={<PizzaFlavorsListPage />} />
        <Route path="/dashboard/beverage/new" element={<BeverageProductWizard />} />
        <Route path="/dashboard/beverage/edit" element={<BeverageProductWizard />} />
        <Route path="/dashboard/beverages" element={<BeveragesListPage />} />

        {/* Dashboard with Layout */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="comandas" element={<ComandaPanel />} />
          <Route path="pdv" element={<PDVPage />} />
          <Route path="pdv/checkout" element={<PDVCheckoutPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="products" element={<MenuManagerPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="financeiro" element={<FinancialPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customer-analytics" element={<CustomerAnalyticsPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="integrations" element={<IntegrationsHubPage />} />
          <Route path="settings" element={<SettingsPage />}>
            <Route index element={<SettingsGeneralPage />} />
            <Route path="operation" element={<SettingsOperationPage />} />
            <Route path="delivery" element={<SettingsDeliveryPage />} />
            <Route path="contact" element={<SettingsContactPage />} />
            <Route path="customize" element={<SettingsCustomizePage />} />
            <Route path="printing" element={<SettingsPrintingPage />} />
            <Route path="profile" element={<SettingsProfilePage />} />
          </Route>
          <Route path="subscription" element={<SubscriptionPage />} />
          <Route path="staff" element={<StaffManagementPage />} />
          <Route path="audit" element={<AuditLogsPage />} />
          <Route path="waiter-orders" element={<WaiterOrdersPage />} />
          <Route path="waiter-pos" element={<WaiterPOSPage />} />
          <Route path="profile" element={<StaffProfilePage />} />
        </Route>

        {/* Public Storefront */}
        <Route element={<StorefrontProviders><Outlet /></StorefrontProviders>}>
          <Route path="/cardapio/:slug" element={<StorefrontPage />} />
          <Route path="/cardapio/:slug/carrinho" element={<CartPage />} />
          <Route path="/cardapio/:slug/pedido/:orderNumber" element={<OrderTrackingPage />} />
          <Route path="/cardapio/:slug/meus-pedidos" element={<OrderHistoryPage />} />
          <Route path="/cardapio/:slug/avaliacoes" element={<ReviewsPage />} />
          <Route path="/cardapio/:slug/promocoes" element={<PromotionsPage />} />
          <Route path="/cardapio/:slug/fidelidade" element={<LoyaltyPage />} />
          <Route path="/cardapio/:slug/finalizar" element={<CheckoutService />} />
          <Route path="/cardapio/:slug/finalizar/endereco" element={<CheckoutAddress />} />
          <Route path="/cardapio/:slug/finalizar/pagamento" element={<CheckoutPayment />} />
          <Route path="/cardapio/:slug/finalizar/resumo" element={<CheckoutSummary />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <Providers>
      <BrowserRouter>
        <AnimatedRoutes />
      </BrowserRouter>
    </Providers>
  );
}

export default App;
