import { useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { getSidebarThemeStyle } from "@/shared/lib/sidebarTheme";
import { useCallback, useMemo } from "react";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";
import {
  mainMenuItems, filterNavItems, isNavItemActive,
} from "@/shared/lib/navigationConfig";

interface DashboardBottomNavProps {
  isStoreOpen: boolean;
  pendingOrdersCount: number;
  sidebarColor?: string | null;
  onMoreClick: () => void;
}

export function DashboardBottomNav({ 
  isStoreOpen, 
  pendingOrdersCount,
  sidebarColor,
  onMoreClick
}: DashboardBottomNavProps) {
  const location = useLocation();
  const { isStaffLoggedIn, role } = useStaffAuth();
  
  // Filter and take first 4 items for bottom nav
  const navItems = useMemo(() => {
    const filtered = filterNavItems(mainMenuItems, {
      isStaffLoggedIn,
      staffRole: role ?? null,
    });
    return filtered.slice(0, 4);
  }, [isStaffLoggedIn, role]);
  
  const sidebarThemeStyle = useMemo(() => getSidebarThemeStyle(sidebarColor), [sidebarColor]);

  // Haptic feedback
  const triggerHaptic = useCallback(() => {
    if ('vibrate' in navigator) {
      navigator.vibrate(10);
    }
  }, []);

  return (
    <nav 
      className="md:hidden fixed bottom-0 inset-x-0 z-50 sidebar-custom bg-sidebar text-sidebar-foreground border-t border-sidebar-border rounded-t-3xl"
      style={{ ...sidebarThemeStyle, paddingBottom: 'env(safe-area-inset-bottom, 0px)', left: 0, right: 0 }}
    >
      {/* Store Status Indicator */}
      <div className="absolute -top-6 left-1/2 -translate-x-1/2">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={cn(
            "px-3 py-1 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-1.5",
            isStoreOpen 
              ? "bg-emerald-500 text-emerald-950" 
              : "bg-destructive text-destructive-foreground"
          )}
        >
          <motion.div
            animate={isStoreOpen ? { 
              scale: [1, 1.3, 1],
              opacity: [1, 0.6, 1]
            } : {}}
            transition={{ 
              duration: 1.5, 
              repeat: isStoreOpen ? Infinity : 0,
              ease: "easeInOut"
            }}
            className={cn(
              "w-2 h-2 rounded-full",
              isStoreOpen ? "bg-emerald-950" : "bg-destructive-foreground/70"
            )}
          />
          {isStoreOpen ? "Aberta" : "Fechada"}
        </motion.div>
      </div>

      <div className="flex items-center justify-evenly pt-3 pb-1 px-1">
        {navItems.map((item) => {
          const isActive = isNavItemActive(item.url, location.pathname, item.end);
          const Icon = item.icon;
          const showBadge = item.showBadge && pendingOrdersCount > 0;
          
          return (
            <Link
              key={item.url}
              to={item.url}
              onClick={triggerHaptic}
              className="relative flex flex-col items-center justify-center flex-1 h-12 gap-0.5 rounded-lg mx-0.5 hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
            >
              <div className="relative z-10">
                <Icon className={cn(
                  "h-5 w-5 transition-all",
                  isActive && "scale-110"
                )} />
                {showBadge && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] flex items-center justify-center bg-red-600 text-white text-[9px] font-bold rounded-full px-0.5"
                  >
                    {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
                  </motion.span>
                )}
              </div>
              <span className={cn(
                "text-[10px] font-medium z-10",
                isActive && "font-bold"
              )}>
                {item.title}
              </span>
            </Link>
          );
        })}
        
        {/* More button */}
        <button
          onClick={() => {
            triggerHaptic();
            onMoreClick();
          }}
          className="relative flex flex-col items-center justify-center flex-1 h-12 gap-0.5 hover:bg-sidebar-accent text-sidebar-foreground rounded-lg mx-0.5 transition-colors"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-medium">Mais</span>
        </button>
      </div>
    </nav>
  );
}
