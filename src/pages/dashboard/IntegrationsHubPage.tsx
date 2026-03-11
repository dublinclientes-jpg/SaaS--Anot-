/**
 * IntegrationsHubPage — Marketing & Integração Hub
 * All features open in standardized fixed-size modals.
 */
import { useState, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { Rocket, TrendingUp, Users, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/shared/lib/utils";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";
import type { DashboardContext } from "@/types";

import { WhatsAppConnectionModal } from "@/components/marketing/WhatsAppConnectionModal";
import { BroadcastModal } from "@/components/marketing/BroadcastModal";
import { CouponsModal } from "@/components/marketing/CouponsModal";
import { AutoMessagesModal } from "@/components/marketing/AutoMessagesModal";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { LoyaltyManager } from "@/components/admin/LoyaltyManager";
import { CampaignHistory } from "@/components/admin/CampaignHistory";
import { RaffleManager } from "@/components/admin/RaffleManager";
import { PromotionsManager } from "@/components/admin/PromotionsManager";
// ─── Image imports ──────────────────────────────────────
import hubWhatsapp from "@/assets/hub-whatsapp.png";
import hubMessages from "@/assets/hub-messages.png";
import hubRocket from "@/assets/hub-rocket.png";
import hubCoupon from "@/assets/hub-coupon.png";
import hubCampaign from "@/assets/hub-campaign.png";
import hubStar from "@/assets/hub-star.png";
import hubHeart from "@/assets/hub-heart.png";
import hubGift from "@/assets/hub-gift.png";
import hubPromotions from "@/assets/hub-promotions.png";

// ─── Types ──────────────────────────────────────────────
interface HubCard {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  gradient: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline";
}

// ─── Card Definitions ───────────────────────────────────
const hubCards: HubCard[] = [
  {
    id: "promotions",
    title: "Promoções",
    subtitle: "Ofertas do cardápio",
    description: "Crie cards promocionais com destaque visual no cardápio digital.",
    image: hubPromotions,
    gradient: "from-orange-500/8 to-amber-500/4",
    badge: "Novo",
    badgeVariant: "default",
  },
  {
    id: "whatsapp",
    title: "WhatsApp",
    subtitle: "Conexão e status",
    description: "Conecte seu WhatsApp para receber pedidos e enviar notificações automáticas.",
    image: hubWhatsapp,
    gradient: "from-green-500/8 to-emerald-500/4",
    badge: "Essencial",
    badgeVariant: "default",
  },
  {
    id: "auto-messages",
    title: "Mensagens Automáticas",
    subtitle: "Notificações de pedidos",
    description: "Configure mensagens automáticas quando o status do pedido mudar.",
    image: hubMessages,
    gradient: "from-purple-500/8 to-violet-500/4",
  },
  {
    id: "broadcast",
    title: "Disparo em Massa",
    subtitle: "Alcance seus clientes",
    description: "Envie promoções e campanhas para toda sua base de clientes via WhatsApp.",
    image: hubRocket,
    gradient: "from-blue-500/8 to-indigo-500/4",
  },
  {
    id: "coupons",
    title: "Cupons de Desconto",
    subtitle: "Atraia mais clientes",
    description: "Crie cupons com % de desconto, valor fixo, validade e limite de uso.",
    image: hubCoupon,
    gradient: "from-amber-500/8 to-yellow-500/4",
  },
  {
    id: "campaigns",
    title: "Campanhas",
    subtitle: "Histórico de envios",
    description: "Visualize o histórico de campanhas enviadas e seus resultados.",
    image: hubCampaign,
    gradient: "from-orange-500/8 to-red-500/4",
  },
  {
    id: "reviews",
    title: "Avaliações",
    subtitle: "Reputação do negócio",
    description: "Acompanhe avaliações dos clientes e melhore sua reputação.",
    image: hubStar,
    gradient: "from-yellow-500/8 to-orange-500/4",
  },
  {
    id: "loyalty",
    title: "Fidelidade",
    subtitle: "Programa de pontos",
    description: "Pontos por pedido, tiers de recompensa e benefícios exclusivos.",
    image: hubHeart,
    gradient: "from-pink-500/8 to-rose-500/4",
  },
  {
    id: "raffle",
    title: "Sorteios",
    subtitle: "Engajamento total",
    description: "Sorteios de combos, brindes e prêmios para seus clientes.",
    image: hubGift,
    gradient: "from-violet-500/8 to-purple-500/4",
  },
];

const modalMeta: Record<string, { title: string; description: string }> = {
  promotions: { title: "Promoções", description: "Gerencie ofertas exibidas no cardápio" },
  whatsapp: { title: "WhatsApp", description: "Conecte e gerencie sua conta WhatsApp" },
  "auto-messages": { title: "Mensagens Automáticas", description: "Configure notificações por status de pedido" },
  broadcast: { title: "Disparo em Massa", description: "Envie mensagens para seus clientes" },
  coupons: { title: "Cupons de Desconto", description: "Gerencie seus cupons promocionais" },
  campaigns: { title: "Campanhas", description: "Histórico de campanhas enviadas" },
  reviews: { title: "Avaliações", description: "Avaliações e feedbacks dos clientes" },
  loyalty: { title: "Fidelidade", description: "Programa de pontos e recompensas" },
  raffle: { title: "Sorteios", description: "Engajamento e sorteios de prêmios" },
};

// ─── Stats bar ──────────────────────────────────────────
const statsItems = [
  { label: "Ferramentas", value: "9", icon: Zap, color: "text-primary" },
  { label: "Clientes alcançados", value: "—", icon: Users, color: "text-blue-500" },
  { label: "Campanhas este mês", value: "—", icon: TrendingUp, color: "text-green-500" },
];

// ─── Component ──────────────────────────────────────────
export default function IntegrationsHubPage() {
  const { store } = useOutletContext<DashboardContext>();
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const closeModal = useCallback(() => setActiveModal(null), []);
  useModalBackHandler(!!activeModal, closeModal);

  const activeCard = hubCards.find((c) => c.id === activeModal);
  const meta = activeModal ? modalMeta[activeModal] : null;

  const renderModalContent = () => {
    if (!activeModal || !store?.id) return null;
    switch (activeModal) {
      case "promotions": return <PromotionsManager storeId={store.id} />;
      case "whatsapp": return <WhatsAppConnectionModal storeId={store.id} />;
      case "auto-messages": return <AutoMessagesModal storeId={store.id} />;
      case "broadcast": return <BroadcastModal storeId={store.id} />;
      case "coupons": return <CouponsModal storeId={store.id} />;
      case "campaigns": return <CampaignHistory storeId={store.id} />;
      case "reviews": return <ReviewsManager storeId={store.id} />;
      case "loyalty": return <LoyaltyManager storeId={store.id} />;
      case "raffle": return <RaffleManager storeId={store.id} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight">Marketing / Integração</h1>
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Todas as ferramentas para crescer seu restaurante</p>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="flex gap-2 sm:gap-3 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {statsItems.map((s) => (
          <div key={s.label} className="flex items-center gap-2 rounded-xl border border-border/60 bg-card px-3 sm:px-4 py-2 sm:py-2.5 shadow-sm shrink-0">
            <s.icon className={cn("w-3.5 h-3.5 sm:w-4 sm:h-4", s.color)} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-foreground leading-none">{s.value}</p>
              <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap">{s.label}</p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Cards Grid — stable layout, no shift */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 w-full">
        {hubCards.map((card, i) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 + i * 0.025 }}
            layout={false}
          >
            <button
              type="button"
              onClick={() => setActiveModal(card.id)}
              className={cn(
                "w-full text-left rounded-xl border border-border/50 bg-card",
                "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.08),0_1px_3px_-1px_rgba(0,0,0,0.06)]",
                "transition-shadow duration-200 ease-out",
                "hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.12),0_4px_8px_-2px_rgba(0,0,0,0.06)]",
                "hover:border-primary/30",
                "active:scale-[0.98] transition-transform duration-100",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "group relative overflow-hidden"
              )}
            >
              <div className={cn("absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300", card.gradient)} />
              <div className="relative p-3 sm:p-3.5 space-y-1.5 sm:space-y-2">
                <div className="flex items-start justify-between">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                    loading="lazy"
                  />
                  {card.badge && (
                    <Badge variant={card.badgeVariant || "default"} className="text-[8px] sm:text-[9px] font-medium px-1.5 py-0.5">
                      {card.badge}
                    </Badge>
                  )}
                </div>
                <div>
                  <h3 className="text-[11px] sm:text-xs font-bold text-foreground group-hover:text-primary transition-colors">{card.title}</h3>
                  <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mt-0.5">{card.subtitle}</p>
                </div>
                <p className="text-[9px] sm:text-[10px] text-muted-foreground/80 leading-relaxed line-clamp-2 hidden sm:block">{card.description}</p>
              </div>
            </button>
          </motion.div>
        ))}
      </div>

      {/* ── Unified Feature Modal ── */}
      <Dialog open={!!activeModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent
          className={cn(
            "flex flex-col p-0 gap-0 rounded-2xl border border-border/60 shadow-2xl bg-white dark:bg-card",
            "w-[100vw] sm:w-[95vw] sm:max-w-[780px]",
            "h-[100dvh] sm:h-[85vh] sm:max-h-[680px]",
            "sm:rounded-2xl rounded-none",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-4",
          )}
        >
          {/* ── Fixed Header ── */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-border/40 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {activeCard && (
                <img
                  src={activeCard.image}
                  alt={activeCard.title}
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
                />
              )}
              <div className="min-w-0">
                <DialogTitle className="text-sm sm:text-[15px] font-semibold leading-tight">
                  {meta?.title}
                </DialogTitle>
                <DialogDescription className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                  {meta?.description}
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* ── Scrollable Body ── */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="px-4 sm:px-6 py-4 sm:py-5">
              {renderModalContent()}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
