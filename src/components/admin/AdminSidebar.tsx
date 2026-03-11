import React, { useMemo, useCallback, useRef, useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { ChevronRight, LogOut, ExternalLink, Eye } from "lucide-react";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, SidebarHeader, SidebarMenuBadge,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/shared/lib/utils";
import { getSidebarThemeStyle } from "@/shared/lib/sidebarTheme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  mainMenuItems, menuManagerItem, bottomMenuItems,
  filterNavItems, isNavItemActive, isMenuManagerActive,
  routePrefetchMap, type NavItem,
} from "@/shared/lib/navigationConfig";

interface StoreData {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  sidebar_color?: string | null;
  is_open_override?: boolean | null;
}

interface AdminSidebarProps {
  store: StoreData | null;
  pendingOrdersCount?: number;
  onLogout: () => void;
  onToggleStoreStatus?: (newStatus: boolean) => void;
  onPreviewClick?: () => void;
}

// Flyout submenu — uses DropdownMenu with hover trigger (portal-based, no overflow clip)
function FlyoutMenuItem({ item, isActive, prefetchRoute }: {
  item: NavItem;
  isActive: boolean;
  prefetchRoute: (path: string) => void;
}) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const handleOpen = () => {
    clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleClose = () => {
    timeoutRef.current = setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  return (
    <SidebarMenuItem
      onMouseEnter={handleOpen}
      onMouseLeave={handleClose}
    >
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            isActive={isActive}
            tooltip={undefined}
            onClick={() => setOpen(prev => !prev)}
          >
            <item.icon />
            <span>{item.title}</span>
            <ChevronRight className="ml-auto size-4 opacity-60" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="right"
          align="start"
          sideOffset={4}
          className="min-w-[200px] rounded-lg"
          onMouseEnter={handleOpen}
          onMouseLeave={handleClose}
        >
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            {item.title}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.subItems?.map((sub) => {
            const isSubActive = location.pathname.startsWith(sub.url);
            return (
              <DropdownMenuItem key={sub.url} asChild className={cn(isSubActive && "bg-accent font-semibold")}>
                <Link
                  to={sub.url}
                  onMouseEnter={() => prefetchRoute(sub.url)}
                  className="gap-2"
                >
                  <sub.icon className="size-4" />
                  <span>{sub.title}</span>
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}

export default function AdminSidebar({ store, pendingOrdersCount = 0, onLogout, onToggleStoreStatus, onPreviewClick }: AdminSidebarProps) {
  const { isStaffLoggedIn, role: staffRole } = useStaffAuth();
  const location = useLocation();

  // Route prefetch cache
  const prefetchedRoutes = useMemo(() => new Set<string>(), []);
  const prefetchRoute = useCallback((path: string) => {
    if (prefetchedRoutes.has(path)) return;
    prefetchedRoutes.add(path);
    routePrefetchMap[path]?.().catch(() => {});
  }, [prefetchedRoutes]);

  const filterOptions = useMemo(() => ({
    isStaffLoggedIn,
    staffRole: staffRole ?? null,
  }), [isStaffLoggedIn, staffRole]);

  const filteredMainMenu = useMemo(() => filterNavItems(mainMenuItems, filterOptions), [filterOptions]);
  const filteredBottomMenu = useMemo(() => filterNavItems(bottomMenuItems, filterOptions), [filterOptions]);
  const showMenuManager = !isStaffLoggedIn || staffRole === "admin";
  const menuManagerActive = isMenuManagerActive(location.pathname);

  const sidebarThemeStyle = useMemo(() => getSidebarThemeStyle(store?.sidebar_color), [store?.sidebar_color]);

  return (
    <Sidebar collapsible="none" className="sidebar-custom" style={sidebarThemeStyle}>
      {/* Header — Store Logo + Name + Status */}
      <SidebarHeader className="px-3 pt-3 pb-1">
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <div className="pointer-events-none absolute -inset-[3px] rounded-full story-ring-gradient" />
            <div className="pointer-events-none absolute -inset-[1px] rounded-full" style={{ backgroundColor: 'hsl(var(--sidebar-bg))' }} />
            <Avatar className="relative h-9 w-9 rounded-full ring-0 shrink-0">
              {store?.logo_url ? (
                <AvatarImage src={store.logo_url} alt={store?.name || "Store"} className="object-cover rounded-full" />
              ) : null}
              <AvatarFallback className="rounded-full bg-sidebar-primary text-sidebar-primary-foreground font-bold text-sm">
                {store?.name?.charAt(0) || "A"}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="grid text-left text-sm leading-tight min-w-0">
            <span className="truncate font-bold text-sidebar-foreground">{store?.name || "Anotô"}</span>
            <span className="truncate text-[10px] text-sidebar-foreground/60">Sistema de Delivery</span>
          </div>
        </div>

        {/* Status badge */}
        <button
          onClick={() => onToggleStoreStatus?.(!store?.is_open_override)}
          className={cn(
            "mt-2 w-full flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
            store?.is_open_override
              ? "bg-primary/15 text-sidebar-foreground hover:bg-primary/25"
              : "bg-destructive/15 text-destructive hover:bg-destructive/25"
          )}
        >
          <span className={cn(
            "h-2 w-2 rounded-full",
            store?.is_open_override ? "bg-primary" : "bg-destructive"
          )} />
          {store?.is_open_override ? "Aberta" : "Fechada"}
        </button>
      </SidebarHeader>

      <SidebarContent>
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMainMenu.map((item) => {
                const isActive = isNavItemActive(item.url, location.pathname, item.end);
                
                // Items with subItems use flyout menu
                if (item.subItems && item.subItems.length > 0) {
                  return (
                    <FlyoutMenuItem
                      key={item.url}
                      item={item}
                      isActive={isActive || location.pathname.startsWith(item.url)}
                      prefetchRoute={prefetchRoute}
                    />
                  );
                }
                
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <NavLink
                        to={item.url}
                        end={item.end}
                        onMouseEnter={() => prefetchRoute(item.url)}
                      >
                        <span className="inline-flex">
                          <item.icon />
                        </span>
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                    {item.showBadge && pendingOrdersCount > 0 && (
                      <SidebarMenuBadge className="bg-destructive text-destructive-foreground rounded-full text-[10px] font-bold px-1.5">
                        {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}

              {/* Menu Manager — hover flyout to the right */}
              {showMenuManager && (
                <FlyoutMenuItem
                  item={menuManagerItem}
                  isActive={menuManagerActive}
                  prefetchRoute={prefetchRoute}
                />
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Bottom Navigation */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredBottomMenu.map((item) => {
                const isActive = isNavItemActive(item.url, location.pathname, item.end);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <NavLink
                        to={item.url}
                        onMouseEnter={() => prefetchRoute(item.url)}
                      >
                        <span className="inline-flex">
                          <item.icon />
                        </span>
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer — Simple direct actions */}
      <SidebarFooter className="px-3 pb-3 pt-1">
        <div className="flex items-center justify-between gap-1">
          <ThemeToggle variant="sidebar" compact />
          {store?.slug && onPreviewClick && (
            <button
              onClick={onPreviewClick}
              className="flex items-center gap-1 text-[11px] font-medium text-sidebar-foreground/70 hover:text-primary transition-colors"
              title="Preview do Cardápio"
            >
              <Eye className="size-3.5" />
              Preview
            </button>
          )}
          {store?.slug && (
            <a
              href={`/cardapio/${store.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[11px] font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors"
              title="Abrir Cardápio"
              onMouseEnter={() => import("@/pages/storefront/StorefrontPage").catch(() => {})}
            >
              <ExternalLink className="size-3.5" />
              Abrir
            </a>
          )}
          <button
            onClick={onLogout}
            className="flex items-center gap-1 text-[11px] font-medium text-sidebar-foreground/70 hover:text-destructive transition-colors"
            title="Sair"
          >
            <LogOut className="size-3.5" />
            Sair
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
