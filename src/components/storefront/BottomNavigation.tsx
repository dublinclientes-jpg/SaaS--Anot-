import { Home, Percent, User, Gift } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { cn } from "@/shared/lib/utils";


export type NavigationTab = "cardapio" | "promocoes" | "sobre" | "fidelidade";

interface BottomNavigationProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  hidden?: boolean;
  showLoyalty?: boolean;
  onProfileClick?: () => void;
}

const baseTabs: { id: NavigationTab; label: string; icon: typeof Home }[] = [
  { id: "cardapio", label: "Início", icon: Home },
  { id: "promocoes", label: "Promoções", icon: Percent },
  { id: "fidelidade", label: "Fidelidade", icon: Gift },
  { id: "sobre", label: "Perfil", icon: User },
];

export default function BottomNavigation({ 
  activeTab, 
  onTabChange, 
  hidden = false,
  showLoyalty = false,
  onProfileClick,
}: BottomNavigationProps) {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  
  let visibleTabs = baseTabs;
  if (!showLoyalty) visibleTabs = visibleTabs.filter(t => t.id !== "fidelidade");
  
  if (hidden) return null;
  
  return (
    <nav aria-label="Navegação principal" className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border/30 safe-area-bottom md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="max-w-4xl mx-auto flex items-center justify-around h-16">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
              key={tab.id}
              onClick={() => {
                if (tab.id === "promocoes" && slug) {
                  navigate(`/cardapio/${slug}/promocoes`);
                } else if (tab.id === "fidelidade" && slug) {
                  navigate(`/cardapio/${slug}/fidelidade`);
                } else if (tab.id === "sobre" && onProfileClick) {
                  onProfileClick();
                } else {
                  onTabChange(tab.id);
                }
              }}
              className={cn(
                "relative flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors active:scale-95",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              <div className="relative">
                <Icon 
                  className={cn(
                    "h-5 w-5 transition-all",
                    isActive && "fill-primary"
                  )} 
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
              </div>
              <span className={cn(
                "text-[11px] transition-all",
                isActive ? "font-semibold" : "font-medium"
              )}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
