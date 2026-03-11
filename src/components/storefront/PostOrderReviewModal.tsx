import { useState, useEffect } from "react";
import { Star, Send, X, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface PostOrderReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  storeName: string;
  customerName: string;
  customerPhone: string;
  orderNumber: number;
  onReviewSubmitted?: () => void;
}

export function PostOrderReviewModal({
  isOpen,
  onClose,
  storeId,
  storeName,
  customerName,
  customerPhone,
  orderNumber,
  onReviewSubmitted,
}: PostOrderReviewModalProps) {
  const isMobile = useIsMobile();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [name, setName] = useState(customerName);
  const [submitting, setSubmitting] = useState(false);
  const [existingReview, setExistingReview] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen && customerPhone) {
      checkExistingReview();
    }
  }, [isOpen, customerPhone, storeId]);

  const checkExistingReview = async () => {
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const { data } = await supabase
      .from("reviews")
      .select("id")
      .eq("store_id", storeId)
      .eq("customer_phone", cleanPhone)
      .maybeSingle();
    if (data) setExistingReview(data.id);
  };

  const handleSubmit = async () => {
    if (rating === 0) { toast.error("Selecione uma nota"); return; }
    if (!name.trim()) { toast.error("Digite seu nome"); return; }

    setSubmitting(true);
    const cleanPhone = customerPhone.replace(/\D/g, "");
    try {
      if (existingReview) {
        const { error } = await supabase.from("reviews").update({
          customer_name: name.trim(), rating, feedback: feedback.trim() || null,
        }).eq("id", existingReview);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("reviews").insert({
          store_id: storeId, customer_phone: cleanPhone,
          customer_name: name.trim(), rating, feedback: feedback.trim() || null,
        });
        if (error) {
          if (error.code === "23505") { toast.error("Você já avaliou este estabelecimento"); onClose(); return; }
          throw error;
        }
      }
      setSubmitted(true);
      onReviewSubmitted?.();
      setTimeout(() => onClose(), 2000);
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Erro ao enviar avaliação");
    } finally {
      setSubmitting(false);
    }
  };

  const displayRating = hoveredRating || rating;
  const getRatingText = (r: number) => {
    switch (r) {
      case 1: return "Muito ruim 😞";
      case 2: return "Ruim 😕";
      case 3: return "Regular 😐";
      case 4: return "Bom 😊";
      case 5: return "Excelente! 🤩";
      default: return "Toque nas estrelas";
    }
  };

  const innerContent = submitted ? (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-8 text-center">
      <div className="w-14 h-14 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
        <Sparkles className="w-7 h-7 text-green-500" />
      </div>
      <h3 className="text-base font-bold mb-1">Obrigado!</h3>
      <p className="text-sm text-muted-foreground">Sua avaliação é muito importante</p>
    </motion.div>
  ) : (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Pedido #{orderNumber}</p>
        <h3 className="text-base font-bold mt-0.5">Como foi sua experiência?</h3>
      </div>

      {/* Stars */}
      <div className="text-center">
        <div className="flex justify-center gap-1.5 mb-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <motion.button
              key={star}
              whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              onClick={() => setRating(star)}
              className="focus:outline-none"
            >
              <Star className={`h-8 w-8 transition-colors ${
                star <= displayRating
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-muted-foreground/25"
              }`} />
            </motion.button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{getRatingText(displayRating)}</p>
      </div>

      {/* Name */}
      <Input
        placeholder="Seu nome"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-10 text-sm"
      />

      {/* Feedback */}
      <Textarea
        placeholder="Comentário (opcional)"
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        rows={2}
        className="resize-none text-sm"
      />

      {/* Actions */}
      <Button className="w-full gap-2" onClick={handleSubmit} disabled={submitting || rating === 0}>
        <Send className="h-3.5 w-3.5" />
        {submitting ? "Enviando..." : existingReview ? "Atualizar" : "Enviar Avaliação"}
      </Button>
      <button onClick={onClose} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1">
        Avaliar depois
      </button>
    </div>
  );

  // Mobile: bottom-sheet matching other drawers
  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-lg bg-card rounded-t-3xl shadow-xl max-h-[85vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>
              <div className="flex justify-end px-4">
                <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="px-6 pb-8 overflow-y-auto">
                {innerContent}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  // Desktop: dialog
  return (
    <Dialog open={isOpen} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-sm p-5">
        {innerContent}
      </DialogContent>
    </Dialog>
  );
}
