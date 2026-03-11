import { Home, Percent, ScrollText, User } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface DesktopFixedNavProps {
  onNavigate: (tab: "inicio" | "promocoes" | "pedidos" | "perfil") => void;
  activeNav?: string;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

const navItems = [
  { id: "inicio" as const, label: "Início", icon: Home },
  { id: "promocoes" as const, label: "Promoções", icon: Percent },
  { id: "pedidos" as const, label: "Pedidos", icon: ScrollText },
  { id: "perfil" as const, label: "Perfil", icon: User },
];

export default function DesktopFixedNav({
  onNavigate,
  activeNav = "inicio",
}: DesktopFixedNavProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border/30 shadow-sm hidden md:block">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 px-6 h-12">
        <nav className="flex items-center gap-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "text-primary bg-primary/5"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
