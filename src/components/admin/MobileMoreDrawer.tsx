import { useMemo } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { X, ExternalLink, LogOut, Sun, Moon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { getSidebarThemeStyle } from "@/shared/lib/sidebarTheme";
import { useTheme } from "@/shared/hooks/useTheme";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";
import { getAllFlatNavItems } from "@/shared/lib/navigationConfig";

interface MobileMoreDrawerProps {
  open: boolean;
  onClose: () => void;
  store: {
    name: string;
    slug: string;
    logo_url?: string | null;
    sidebar_color?: string | null;
    use_comanda_mode?: boolean;
  } | null;
  onLogout: () => void;
}

export function MobileMoreDrawer({ open, onClose, store, onLogout }: MobileMoreDrawerProps) {
  const { theme, setTheme } = useTheme();
  const { isStaffLoggedIn, role, name, logout } = useStaffAuth();
  
  // Get all nav items from centralized config
  const menuItems = useMemo(() => {
    return getAllFlatNavItems({
      isStaffLoggedIn,
      staffRole: role ?? null,
      useComandaMode: store?.use_comanda_mode,
    });
  }, [isStaffLoggedIn, role, store?.use_comanda_mode]);

  const sidebarThemeStyle = useMemo(() => getSidebarThemeStyle(store?.sidebar_color), [store?.sidebar_color]);

  const handleLogout = () => {
    onClose();
    if (isStaffLoggedIn) {
      logout();
    } else {
      onLogout();
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
        onClick={onClose}
      />
      
      {/* Bottom Sheet Drawer */}
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 350 }}
        className="fixed bottom-0 left-0 right-0 z-50 sidebar-custom bg-sidebar text-sidebar-foreground rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
        style={{ ...sidebarThemeStyle, paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-sidebar-foreground/30" />
        </div>
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            {isStaffLoggedIn ? (
              <div className="w-10 h-10 rounded-full bg-sidebar-primary flex items-center justify-center shadow-lg ring-2 ring-sidebar-foreground/10">
                <span className="text-sidebar-primary-foreground font-bold text-lg uppercase">
                  {name?.charAt(0) || "F"}
                </span>
              </div>
            ) : store?.logo_url ? (
              <img 
                src={store.logo_url} 
                alt={store.name} 
                className="w-10 h-10 rounded-full object-cover shadow-lg ring-2 ring-sidebar-foreground/10"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-sidebar-primary flex items-center justify-center shadow-lg ring-2 ring-sidebar-foreground/10">
                <span className="text-sidebar-primary-foreground font-bold text-lg">
                  {store?.name?.charAt(0) || "A"}
                </span>
              </div>
            )}
            <div>
              <h2 className="font-bold text-sidebar-foreground">
                {isStaffLoggedIn ? name : (store?.name || "Minha Loja")}
              </h2>
              <p className="text-xs text-sidebar-foreground/50">
                {isStaffLoggedIn ? `Logado como ${role}` : "Painel de Controle"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {store?.slug && !isStaffLoggedIn && (
              <a
                href={`/cardapio/${store.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full hover:bg-sidebar-accent transition-colors"
              >
                <ExternalLink className="w-5 h-5 text-sidebar-foreground" />
              </a>
            )}
            <button 
              onClick={onClose}
              className="p-2 rounded-full hover:bg-sidebar-accent transition-colors"
            >
              <X className="w-5 h-5 text-sidebar-foreground" />
            </button>
          </div>
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-4 gap-3">
            {menuItems.map((item) => (
              <Link
                key={item.url}
                to={item.url}
                onClick={onClose}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-sidebar-accent hover:bg-sidebar-accent/80 transition-colors"
              >
                <item.icon className="w-6 h-6 text-sidebar-foreground" />
                <span className="text-[11px] font-medium text-sidebar-foreground text-center leading-tight">
                  {item.title}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-sidebar-border px-4 py-3 flex items-center justify-between">
          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent transition-colors"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-sidebar-foreground" />
            ) : (
              <Moon className="w-4 h-4 text-sidebar-foreground" />
            )}
          </button>
          
          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent transition-colors"
          >
            <LogOut className="w-4 h-4 text-sidebar-foreground" />
          </button>
        </div>
      </motion.div>
    </>
  );
}
