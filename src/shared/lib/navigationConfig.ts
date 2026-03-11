/**
 * navigationConfig.ts — Single source of truth for all dashboard navigation.
 * Consumed by: AdminSidebar, DashboardBottomNav, MobileMoreDrawer.
 * 
 * RULES:
 * - All menu items live here. No component defines its own nav items.
 * - Role filtering is centralized via filterNavItems().
 * - Route prefetch map is centralized via routePrefetchMap.
 */
import {
  LayoutDashboard,
  Monitor,
  ChefHat,
  ShoppingBag,
  TrendingUp,
  DollarSign,
  Users,
  TableProperties,
  Package,
  Sparkles,
  Warehouse,
  Ticket,
  Image,
  Percent,
  PenLine,
  Plug,
  Settings,
  CreditCard,
  UserCircle,
  Receipt,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import type { StaffRole } from "@/modules/auth/hooks/useStaffAuth";

// ─── Types ───────────────────────────────────────────────────

export interface NavItem {
  /** Display label */
  title: string;
  /** Route path */
  url: string;
  /** Lucide icon component */
  icon: LucideIcon;
  /** Which roles can see this item. Defaults to ['admin'] */
  allowedRoles: StaffRole[];
  /** If true, only visible when logged in as staff (not owner) */
  staffOnly?: boolean;
  /** If true, only visible when store.use_comanda_mode is true */
  requiresComandaMode?: boolean;
  /** Show pending orders badge on this item */
  showBadge?: boolean;
  /** Sub-items for flyout/expandable menus */
  subItems?: Omit<NavItem, "allowedRoles" | "staffOnly" | "requiresComandaMode" | "showBadge" | "subItems">[];
  /** If true, route matching should be exact (e.g. /dashboard but not /dashboard/orders) */
  end?: boolean;
}

// ─── Main Menu Items ─────────────────────────────────────────

export const mainMenuItems: NavItem[] = [
  { title: "Início", url: "/dashboard", icon: LayoutDashboard, allowedRoles: ["admin"], end: true },
  { title: "PDV", url: "/dashboard/pdv", icon: Monitor, allowedRoles: ["admin"] },
  { title: "Fazer Pedido", url: "/dashboard/waiter-pos", icon: Monitor, allowedRoles: ["garcom"], staffOnly: true },
  { title: "Cozinha", url: "/dashboard/comandas", icon: ChefHat, allowedRoles: ["admin"], requiresComandaMode: true },
  { title: "Meus Pedidos", url: "/dashboard/waiter-orders", icon: ClipboardList, allowedRoles: ["garcom"], staffOnly: true },
  { title: "Pedidos", url: "/dashboard/orders", icon: ShoppingBag, allowedRoles: ["admin"], showBadge: true },
  { title: "Analytics", url: "/dashboard/analytics", icon: TrendingUp, allowedRoles: ["admin"] },
  { title: "Financeiro", url: "/dashboard/financeiro", icon: DollarSign, allowedRoles: ["admin"] },
  { title: "Clientes", url: "/dashboard/customers", icon: Users, allowedRoles: ["admin"], subItems: [
    { title: "Base de Clientes", url: "/dashboard/customers", icon: Users },
    { title: "Analytics RFM", url: "/dashboard/customer-analytics", icon: TrendingUp },
  ] },
  { title: "Mesas", url: "/dashboard/tables", icon: TableProperties, allowedRoles: ["admin"] },
];

// ─── Menu Manager (with sub-items) ──────────────────────────

export const menuManagerItem: NavItem = {
  title: "Gestor de Cardápio",
  url: "/dashboard/products",
  icon: Package,
  allowedRoles: ["admin"],
  subItems: [
    { title: "Produtos", url: "/dashboard/products", icon: Package },
    { title: "Estoque", url: "/dashboard/inventory", icon: Warehouse },
  ],
};

// ─── Bottom / Secondary Menu ─────────────────────────────────

export const bottomMenuItems: NavItem[] = [
  { title: "Marketing/Integração", url: "/dashboard/integrations", icon: Plug, allowedRoles: ["admin"] },
  { title: "Configurações", url: "/dashboard/settings", icon: Settings, allowedRoles: ["admin"] },
  { title: "Assinatura", url: "/dashboard/subscription", icon: CreditCard, allowedRoles: ["admin"] },
  { title: "Meu Perfil", url: "/dashboard/profile", icon: UserCircle, allowedRoles: ["garcom"], staffOnly: true },
];

// ─── Route Prefetch Map ──────────────────────────────────────

export const routePrefetchMap: Record<string, () => Promise<unknown>> = {
  "/dashboard": () => import("@/pages/dashboard/DashboardHome"),
  "/dashboard/pdv": () => import("@/pages/dashboard/PDVPageNew"),
  "/dashboard/comandas": () => import("@/pages/dashboard/ComandaPanel"),
  "/dashboard/orders": () => import("@/pages/dashboard/OrdersPage"),
  "/dashboard/analytics": () => import("@/pages/dashboard/AnalyticsPage"),
  "/dashboard/customers": () => import("@/pages/dashboard/CustomersPage"),
  "/dashboard/customer-analytics": () => import("@/pages/dashboard/CustomerAnalyticsPage"),
  "/dashboard/products": () => import("@/pages/dashboard/MenuManagerPage"),
  "/dashboard/integrations": () => import("@/pages/dashboard/IntegrationsHubPage"),
  "/dashboard/settings": () => import("@/pages/dashboard/SettingsPage"),
};

// Cache for already loaded routes
const loadedRoutes = new Set<string>();

/**
 * Preloads all dashboard route chunks. Called once when DashboardLayout mounts.
 */
export function preloadDashboardRoutes() {
  Object.entries(routePrefetchMap).forEach(([path, loader]) => {
    if (!loadedRoutes.has(path)) {
      loader()
        .then(() => loadedRoutes.add(path))
        .catch(() => {});
    }
  });
}

// ─── Filtering Logic ─────────────────────────────────────────

interface FilterOptions {
  isStaffLoggedIn: boolean;
  staffRole: StaffRole | null;
  useComandaMode?: boolean;
}

/**
 * Filters nav items based on the current user's role and store settings.
 * This is the ONLY place where role-based filtering logic lives.
 */
export function filterNavItems(items: NavItem[], options: FilterOptions): NavItem[] {
  const { isStaffLoggedIn, staffRole, useComandaMode } = options;

  return items.filter((item) => {
    // Comanda mode gate
    if (item.requiresComandaMode && !useComandaMode) return false;

    if (isStaffLoggedIn && staffRole) {
      // Staff user — check allowed roles
      return item.allowedRoles.includes(staffRole);
    }

    // Owner/admin via Supabase Auth — hide staff-only items
    return !item.staffOnly;
  });
}

/**
 * Checks if a given path is "active" for a nav item.
 */
export function isNavItemActive(itemUrl: string, currentPath: string, end?: boolean): boolean {
  if (end) return currentPath === itemUrl;
  return currentPath.startsWith(itemUrl);
}

/**
 * Returns all URLs that should mark the menuManager flyout as active.
 */
export function isMenuManagerActive(currentPath: string): boolean {
  const prefixes = ["/dashboard/products", "/dashboard/inventory"];
  return prefixes.some((p) => currentPath.startsWith(p));
}

/**
 * Flattened list of all nav items (main + menuManager sub-items + bottom).
 * Useful for MobileMoreDrawer grid view.
 */
export function getAllFlatNavItems(options: FilterOptions): NavItem[] {
  const main = filterNavItems(mainMenuItems, options);
  const showMenuManager = !options.isStaffLoggedIn || options.staffRole === "admin";

  // For mobile grid: expand menuManager sub-items inline
  const menuManagerFlat: NavItem[] = showMenuManager && menuManagerItem.subItems
    ? menuManagerItem.subItems.map((sub) => ({
        ...sub,
        allowedRoles: ["admin"] as StaffRole[],
      }))
    : [];

  const bottom = filterNavItems(bottomMenuItems, options);

  return [...main, ...menuManagerFlat, ...bottom];
}
