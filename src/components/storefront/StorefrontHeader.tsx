import { ScrollText, Clock, DollarSign, Star, MapPin, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import bannerShadow from "@/assets/banner-shadow.webp";

/* ─── Sub-components for clean structure ─── */

interface BannerWrapperProps {
  children: React.ReactNode;
}

function BannerWrapper({ children }: BannerWrapperProps) {
  return (
    <div className="relative w-full overflow-hidden rounded-b-3xl md:mx-auto md:mt-4 md:rounded-3xl aspect-[8/3] md:aspect-auto md:h-80">
      {children}
    </div>
  );
}

function BannerImage({ src, alt }: { src: string; alt: string }) {
  return (
    <OptimizedImage
      src={src}
      alt={alt}
      aspectRatio="auto"
      className="h-full w-full object-cover object-center"
      priority
    />
  );
}

function BannerGradientOverlay() {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: "linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.35) 100%)",
      }}
    />
  );
}

/* ─── Types ─── */

interface StoreData {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  banner_url: string | null;
  banner_mobile_url?: string | null;
  primary_color: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  open_hour: number | null;
  close_hour: number | null;
  is_open_override: boolean | null;
  about_us: string | null;
  estimated_prep_time: number | null;
  estimated_delivery_time: number | null;
  google_maps_link: string | null;
  schedule?: unknown;
  min_order_value?: number | null;
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
}

interface StorefrontHeaderProps {
  store: StoreData;
  reviewStats?: ReviewStats;
  onRatingClick?: () => void;
  onStoreInfoClick?: () => void;
}

/* ─── Main component ─── */

export default function StorefrontHeader({ store, reviewStats, onRatingClick, onStoreInfoClick }: StorefrontHeaderProps) {
  const navigate = useNavigate();
  const { isOpen } = useStoreStatus();
  const isMobile = useIsMobile();

  const activeBannerUrl = isMobile
    ? (store.banner_mobile_url || store.banner_url)
    : store.banner_url;

  const hasBannerArea = !!activeBannerUrl;

  const formatHour = (hour: number | null) => {
    if (hour === null) return null;
    return `${String(hour).padStart(2, '0')}:00`;
  };

  const openHour = formatHour(store.open_hour);
  const closeHour = formatHour(store.close_hour);
  const hasSchedule = openHour && closeHour;

  const navigateToOrders = () => {
    try {
      navigate(`/cardapio/${store.slug}/meus-pedidos`);
    } catch {
      window.location.href = `/cardapio/${store.slug}/meus-pedidos`;
    }
  };

  return (
    <div className="relative font-storefront">
      {/* ── Banner block ── */}
      {activeBannerUrl ? (
        <div className="relative pb-3">
          <img
            src={bannerShadow}
            alt=""
            aria-hidden="true"
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-[88%] h-5 object-fill pointer-events-none select-none z-0"
          />
          <div className="relative z-10">
            <BannerWrapper>
              <BannerImage src={activeBannerUrl} alt={store.name} />
              <BannerGradientOverlay />
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-3 top-3 z-20 w-11 h-11 bg-white/90 hover:bg-white rounded-full shadow-md border border-border/50 md:hidden active:scale-95 transition-transform"
                onClick={navigateToOrders}
              >
                <ScrollText className="h-5 w-5 text-foreground" />
              </Button>
            </BannerWrapper>
          </div>
        </div>
      ) : (
        <div className="relative md:mt-4">
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-3 w-11 h-11 bg-card hover:bg-muted rounded-full shadow-sm border border-border md:hidden z-10 active:scale-95 transition-transform"
            onClick={navigateToOrders}
          >
            <ScrollText className="h-5 w-5 text-foreground" />
          </Button>
        </div>
      )}

      {/* ── Store info ── */}
      <div className={cn("relative bg-card md:rounded-none pt-3 md:pt-6")}>
        <div className="px-4 md:px-5 md:mx-auto">
          <div className="flex items-center gap-3 md:items-start md:gap-4">
            <button
              onClick={onStoreInfoClick}
              className={cn(
                "group relative flex-shrink-0 focus:outline-none transition-transform active:scale-95 z-10",
                hasBannerArea ? "-mt-10 md:-mt-14" : ""
              )}
            >
              <div className="md:hidden pointer-events-none absolute -inset-[3px] rounded-full story-ring-gradient" />
              <div className="md:hidden pointer-events-none absolute -inset-[1px] rounded-full bg-background" />
              <div className="relative h-[72px] w-[72px] md:h-[120px] md:w-[120px] rounded-full md:rounded-xl border-0 md:border md:border-border/30 shadow-lg overflow-hidden bg-white flex items-center justify-center">
                {store.logo_url ? (
                  <OptimizedImage
                    src={store.logo_url}
                    alt={store.name}
                    aspectRatio="auto"
                    className="h-full w-full object-cover md:object-contain md:p-1"
                    priority
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-primary">
                    <span className="text-2xl md:text-4xl font-bold text-primary-foreground">
                      {store.name.charAt(0)}
                    </span>
                  </div>
                )}
              </div>
            </button>

            <div className={cn("flex-1 min-w-0 md:pt-0", hasBannerArea ? "-mt-3 md:mt-0" : "")}>
              <button onClick={onStoreInfoClick} className="text-left focus:outline-none md:pointer-events-none">
                <h1 className="text-[22px] md:text-3xl font-extrabold leading-tight text-foreground">{store.name}</h1>
              </button>
              {store.about_us && (
                <p className="text-sm md:text-sm text-muted-foreground line-clamp-1 mt-0.5">{store.about_us}</p>
              )}

              <div className="hidden md:flex items-center gap-2 mt-2 flex-wrap">
                <span className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-medium",
                  isOpen ? "text-success" : "text-destructive"
                )}>
                  {isOpen ? 'Aberto' : 'Fechado'}
                  {!isOpen && hasSchedule && ` · Abrimos às ${openHour}`}
                </span>
                <span className="text-muted-foreground">•</span>
                {store.address && (
                  <>
                    {store.google_maps_link ? (
                      <a
                        href={store.google_maps_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="truncate max-w-[200px]">{store.address}</span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="truncate max-w-[200px]">{store.address}</span>
                      </span>
                    )}
                    <span className="text-muted-foreground">•</span>
                  </>
                )}
                <button
                  onClick={onStoreInfoClick}
                  className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  Mais informações
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 pt-3 border-t border-border/40 md:hidden">
            {hasSchedule && (
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
                <span className="text-xs text-muted-foreground">{openHour} - {closeHour}</span>
              </div>
            )}
            {store.min_order_value && store.min_order_value > 0 && (
              <div className="flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-muted-foreground/70" />
                <span className="text-xs text-muted-foreground">Mín. {formatCurrency(store.min_order_value)}</span>
              </div>
            )}
            {store.address && (
              store.google_maps_link ? (
                <a href={store.google_maps_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-primary transition-colors group">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-primary" />
                  <span className="text-xs text-muted-foreground group-hover:text-primary truncate max-w-[140px]">{store.address}</span>
                </a>
              ) : (
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground/70" />
                  <span className="text-xs text-muted-foreground truncate max-w-[140px]">{store.address}</span>
                </div>
              )
            )}
            <button onClick={onStoreInfoClick} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
              <span className="text-xs font-semibold text-foreground">Mais informações</span>
            </button>
          </div>

          <div className="flex items-center gap-2 mt-3 pb-1 md:hidden">
            <span className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border",
              isOpen ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"
            )}>
              <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-success" : "bg-destructive")} />
              {isOpen ? 'Aberto agora' : 'Fechado'}
            </span>
            {(store.estimated_prep_time || store.estimated_delivery_time) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/50">
                <Timer className="h-3.5 w-3.5" />
                {store.estimated_prep_time && store.estimated_delivery_time
                  ? `${store.estimated_prep_time}-${store.estimated_prep_time + store.estimated_delivery_time} min`
                  : store.estimated_prep_time ? `${store.estimated_prep_time} min` : `${store.estimated_delivery_time} min`
                }
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
