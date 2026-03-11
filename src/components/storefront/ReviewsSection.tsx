import { useState, useEffect, useCallback } from "react";
import { Star, Send, Trash2, Pencil, MessageSquare, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

/* ── helpers ─────────────────────────────────────── */

/** Unique device fingerprint stored in localStorage */
function getDeviceId(): string {
  const key = "anoto_device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

/* ── types ───────────────────────────────────────── */

interface Review {
  id: string;
  customer_name: string;
  customer_phone: string;
  rating: number;
  feedback: string | null;
  store_response: string | null;
  response_at: string | null;
  created_at: string;
}

interface ReviewsSectionProps {
  storeId: string;
  storeName: string;
}

/* ── animated star selector ─────────────────────── */

function StarSelector({
  value,
  onChange,
  size = "md",
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: "sm" | "md";
}) {
  const px = size === "sm" ? "h-4 w-4" : "h-9 w-9";
  const interactive = !!onChange;

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <motion.div
          key={star}
          whileTap={interactive ? { scale: 1.35, rotate: -12 } : undefined}
          whileHover={interactive ? { scale: 1.15 } : undefined}
          transition={{ type: "spring", stiffness: 400, damping: 12 }}
        >
          <Star
            className={`${px} transition-colors duration-200 ${
              star <= value
                ? "fill-yellow-400 text-yellow-400 drop-shadow-[0_0_6px_rgba(250,204,21,0.45)]"
                : "text-muted-foreground/25"
            } ${interactive ? "cursor-pointer" : ""}`}
            onClick={() => onChange?.(star)}
          />
        </motion.div>
      ))}
    </div>
  );
}

/* ── single review card (App Store style) ────────── */

function ReviewCard({
  review,
  isOwn,
  onEdit,
  onDelete,
}: {
  review: Review;
  isOwn: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
      className="py-3 first:pt-0 border-b border-border/40 last:border-0"
    >
      {/* row 1 — stars + date */}
      <div className="flex items-center justify-between mb-1">
        <StarSelector value={review.rating} size="sm" />
        <span className="text-[11px] text-muted-foreground">{formatDate(review.created_at)}</span>
      </div>

      {/* row 2 — name + actions */}
      <div className="flex items-center justify-between mb-1">
        <p className="text-sm font-semibold text-foreground leading-tight">{review.customer_name}</p>
        {isOwn && (
          <div className="flex gap-1">
            <button
              onClick={onEdit}
              className="p-1 rounded-md hover:bg-muted transition-colors"
              aria-label="Editar avaliação"
            >
              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
            <button
              onClick={onDelete}
              className="p-1 rounded-md hover:bg-destructive/10 transition-colors"
              aria-label="Excluir avaliação"
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive/70" />
            </button>
          </div>
        )}
      </div>

      {/* row 3 — feedback */}
      {review.feedback && (
        <p className="text-sm italic text-muted-foreground leading-relaxed">{review.feedback}</p>
      )}

      {/* store response */}
      {review.store_response && (
        <div className="mt-2.5 pl-3 border-l-2 border-primary/30 space-y-0.5">
          <p className="text-[11px] font-semibold text-primary">Resposta do estabelecimento</p>
          <p className="text-xs text-muted-foreground">{review.store_response}</p>
        </div>
      )}
    </motion.div>
  );
}

/* ── rating distribution bar (App Store) ─────────── */

function RatingDistribution({ reviews }: { reviews: Review[] }) {
  const total = reviews.length;
  if (total === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = reviews.filter((r) => r.rating === star).length;
        const pct = (count / total) * 100;
        return (
          <div key={star} className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground w-3 text-right">{star}</span>
            <div className="flex-1 h-[6px] rounded-full bg-muted overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-yellow-400"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── main component ──────────────────────────────── */

export function ReviewsSection({ storeId, storeName }: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [userName, setUserName] = useState("");
  const [userRating, setUserRating] = useState(0);
  const [userFeedback, setUserFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const deviceId = getDeviceId();

  useEffect(() => {
    const saved = localStorage.getItem("anoto_customer_name");
    if (saved) setUserName(saved);
  }, []);

  /* ── fetch reviews ─── */
  const fetchReviews = useCallback(async () => {
    const { data } = await supabase
      .from("reviews")
      .select("id, customer_name, customer_phone, rating, feedback, store_response, response_at, created_at")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false });
    setReviews(data || []);
    setLoading(false);
  }, [storeId]);

  useEffect(() => {
    fetchReviews();
    const channel = supabase
      .channel(`reviews-rt-${storeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reviews", filter: `store_id=eq.${storeId}` }, () => fetchReviews())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [storeId, fetchReviews]);

  /* ── submit / update ─── */
  const handleSubmit = async () => {
    if (!userName.trim() || userName.trim().length < 2) {
      toast.error("Digite seu nome (mínimo 2 caracteres)");
      return;
    }
    if (userRating === 0) {
      toast.error("Selecione a quantidade de estrelas");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from("reviews")
          .update({
            customer_name: userName.trim(),
            rating: userRating,
            feedback: userFeedback.trim() || null,
          })
          .eq("id", editingId);
        if (error) throw error;
        toast.success("Avaliação atualizada!");
      } else {
        const { error } = await supabase.from("reviews").insert({
          store_id: storeId,
          customer_phone: deviceId,
          customer_name: userName.trim(),
          rating: userRating,
          feedback: userFeedback.trim() || null,
        });
        if (error) throw error;
        toast.success("Avaliação enviada!");
      }

      localStorage.setItem("anoto_customer_name", userName.trim());
      resetForm();
      fetchReviews();
    } catch (err) {
      console.error("Review error:", err);
      toast.error("Erro ao enviar avaliação");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setUserRating(0);
    setUserFeedback("");
  };

  const startEdit = (review: Review) => {
    setEditingId(review.id);
    setUserName(review.customer_name);
    setUserRating(review.rating);
    setUserFeedback(review.feedback || "");
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir avaliação");
      return;
    }
    toast.success("Avaliação excluída");
    fetchReviews();
  };

  /* ── computed ─── */
  const avg = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const ownReviewIds = new Set(reviews.filter((r) => r.customer_phone === deviceId).map((r) => r.id));

  /* ── render ─── */
  return (
    <div className="space-y-4">
      {/* ── App Store style summary ── */}
      <div className="flex gap-4 items-center">
        <div className="text-center shrink-0">
          <p className="text-4xl font-bold text-foreground leading-none">{avg.toFixed(1)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">de 5</p>
        </div>
        <div className="flex-1 space-y-1.5">
          <RatingDistribution reviews={reviews} />
          <p className="text-[11px] text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"}
          </p>
        </div>
      </div>

      {/* ── action button ── */}
      <Button
        size="sm"
        onClick={() => { resetForm(); setShowForm(true); }}
        className="w-full gap-2 text-sm"
        variant="outline"
      >
        <MessageSquare className="h-4 w-4" />
        Escrever uma avaliação
      </Button>

      {/* ── inline form ── */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="bg-muted/40 rounded-xl p-4 space-y-3 border border-border/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">
                  {editingId ? "Editar avaliação" : "Nova avaliação"}
                </p>
                <button onClick={resetForm} className="p-1 rounded-md hover:bg-muted transition-colors">
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>

              <Input
                placeholder="Seu nome"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="text-sm"
                maxLength={60}
              />

              <div className="flex justify-center py-1">
                <StarSelector value={userRating} onChange={setUserRating} />
              </div>

              <Textarea
                placeholder="Conte sua experiência (opcional)..."
                value={userFeedback}
                onChange={(e) => setUserFeedback(e.target.value)}
                rows={2}
                className="text-sm resize-none"
                maxLength={500}
              />

              <Button
                className="w-full gap-2 text-sm"
                onClick={handleSubmit}
                disabled={submitting}
                size="sm"
              >
                {submitting ? (
                  "Enviando..."
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    {editingId ? "Atualizar" : "Enviar avaliação"}
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── reviews list ── */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="py-3 animate-pulse space-y-2">
              <div className="h-3 bg-muted rounded w-28" />
              <div className="h-3 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Star className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm font-medium">Nenhuma avaliação ainda</p>
          <p className="text-xs">Seja o primeiro a avaliar {storeName}!</p>
        </div>
      ) : (
        <div className="max-h-80 overflow-y-auto pr-1">
          <AnimatePresence mode="popLayout">
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                isOwn={ownReviewIds.has(review.id)}
                onEdit={() => startEdit(review)}
                onDelete={() => handleDelete(review.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
