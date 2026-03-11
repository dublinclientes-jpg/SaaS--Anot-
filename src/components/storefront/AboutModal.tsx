import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Clock, MapPin, Phone, MessageCircle, Instagram, Navigation, Timer, Star } from "lucide-react";

import { useIsMobile } from "@/shared/hooks/use-mobile";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { parseSchedule, isStoreOpenNow, getFormattedWeekSchedule } from "@/shared/lib/scheduleUtils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { ReviewsSection } from "./ReviewsSection";

interface StoreData {
  id: string;
  name: string;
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
}

interface AboutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  store: StoreData;
}

export default function AboutModal({ open, onOpenChange, store }: AboutModalProps) {
  const isMobile = useIsMobile();
  
  const { isOpen } = useStoreStatus();
  const onClose = () => onOpenChange(false);

  const schedule = useMemo(() => parseSchedule(store.schedule), [store.schedule]);
  const { statusText } = useMemo(() => isStoreOpenNow(schedule, store.is_open_override, store.open_hour ?? undefined, store.close_hour ?? undefined), [schedule, store.is_open_override, store.open_hour, store.close_hour]);
  const weekSchedule = useMemo(() => getFormattedWeekSchedule(schedule), [schedule]);

  const prepTime = store.estimated_prep_time ?? 25;
  const deliveryTime = store.estimated_delivery_time ?? 20;
  const estimatedTimeText = `${prepTime}-${prepTime + deliveryTime} min`;

  const openWhatsApp = () => {
    if (store.whatsapp) {
      const cleanPhone = store.whatsapp.replace(/\D/g, "");
      window.open(`https://wa.me/${cleanPhone}`, "_blank");
    }
  };

  const openInstagram = () => {
    if (store.instagram) {
      const handle = store.instagram.replace("@", "");
      window.open(`https://instagram.com/${handle}`, "_blank");
    }
  };

  const content = (
    <div className="space-y-5">
      {/* Status & Time */}
      <div className="flex flex-wrap gap-2">
        <span className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium",
          isOpen ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
        )}>
          <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-success" : "bg-destructive")} />
          {statusText}
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
          <Timer className="w-3.5 h-3.5" />
          {estimatedTimeText}
        </span>
      </div>

      {/* Schedule */}
      <div className="space-y-2">
        <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          Horários de Funcionamento
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {weekSchedule.map((day) => (
            <div key={day.day} className={cn("text-xs p-2 rounded-lg", day.isOpen ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
              <span className="font-medium">{day.day}</span>
              <div className="mt-0.5 space-y-0.5">
                {day.isOpen ? day.slots.map((slot, i) => (
                  <div key={i} className="text-[10px]">{String(slot.open).padStart(2, "0")}:00 - {String(slot.close).padStart(2, "0")}:00</div>
                )) : <span className="text-[10px]">Fechado</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      {store.about_us && (
        <div className="space-y-1.5">
          <h3 className="font-semibold text-sm text-foreground">Sobre</h3>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{store.about_us}</p>
        </div>
      )}

      {/* Address */}
      {store.address && (
        <div className="space-y-2">
          <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            Endereço
          </h3>
          <p className="text-sm text-muted-foreground">{store.address}</p>
          {store.google_maps_link && (
            <div className="space-y-2">
              <div className="relative w-full h-36 rounded-lg overflow-hidden border border-border/50 bg-muted">
                <iframe
                  src={`https://www.google.com/maps?q=${encodeURIComponent(store.address)}&output=embed`}
                  width="100%" height="100%" style={{ border: 0 }}
                  allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Localização"
                />
              </div>
              <a href={store.google_maps_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
                <Navigation className="w-4 h-4" />
                Abrir no Google Maps
              </a>
            </div>
          )}
        </div>
      )}

      {/* Contact */}
      {(store.phone || store.whatsapp || store.instagram) && (
        <div className="space-y-2">
          <h3 className="font-semibold text-sm text-foreground">Contato</h3>
          <div className="flex flex-wrap gap-2">
            {store.phone && (
              <a href={`tel:${store.phone}`} className="flex items-center gap-2 px-3 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm transition-colors">
                <Phone className="w-4 h-4 text-primary" />
                {store.phone}
              </a>
            )}
            {store.whatsapp && (
              <Button variant="outline" size="sm" onClick={openWhatsApp} className="gap-2 bg-green-500/10 border-green-500/30 text-green-600 hover:bg-green-500/20 hover:text-green-700">
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </Button>
            )}
            {store.instagram && (
              <Button variant="outline" size="sm" onClick={openInstagram} className="gap-2 bg-pink-500/10 border-pink-500/30 text-pink-600 hover:bg-pink-500/20 hover:text-pink-700">
                <Instagram className="w-4 h-4" />
                {store.instagram.startsWith("@") ? store.instagram : `@${store.instagram}`}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Reviews */}
      <div className="space-y-2 pt-3 border-t border-border/50">
        <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Star className="w-4 h-4 text-yellow-500" />
          Avaliações
        </h3>
        <ReviewsSection storeId={store.id} storeName={store.name} />
      </div>

    </div>
  );

  if (isMobile) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            style={{ touchAction: "none" }}
            onTouchMove={(e) => e.preventDefault()}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed inset-0 bg-muted flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border/50 shrink-0">
                <h2 className="text-base font-bold text-foreground">{store.name}</h2>
                <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-safe">
                {content}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/50 shrink-0">
          <h2 className="text-base font-bold text-foreground">{store.name}</h2>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {content}
        </div>
      </DialogContent>
    </Dialog>
  );
}
