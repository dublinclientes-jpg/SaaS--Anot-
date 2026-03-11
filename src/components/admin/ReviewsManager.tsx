// Reviews Manager - Admin Panel (no nested modals)
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Star, MessageSquare, Send, Search,
  Reply, BarChart3, List, ChevronLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { ReviewsAnalyticsChart } from "./charts/ReviewsAnalyticsChart";
import { usePagination } from "@/shared/hooks/usePagination";
import { PaginationControls } from "@/components/admin/PaginationControls";

interface Review {
  id: string;
  customer_name: string;
  customer_phone: string;
  rating: number;
  feedback: string | null;
  store_response: string | null;
  response_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ReviewsManagerProps {
  storeId: string;
}

export function ReviewsManager({ storeId }: ReviewsManagerProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [filterResponse, setFilterResponse] = useState<string>("all");
  const [submitting, setSubmitting] = useState(false);
  const pagination = usePagination(20);

  // Inline reply (replaces nested dialog)
  const [replyingTo, setReplyingTo] = useState<Review | null>(null);
  const [responseText, setResponseText] = useState("");

  useEffect(() => {
    if (storeId) {
      loadReviews();
      const channel = supabase
        .channel("admin-reviews")
        .on("postgres_changes", { event: "*", schema: "public", table: "reviews", filter: `store_id=eq.${storeId}` }, () => loadReviews())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [storeId]);

  useEffect(() => {
    if (storeId && !loading) loadReviews();
  }, [pagination.page, pagination.pageSize]);

  const loadReviews = async () => {
    try {
      const { count } = await supabase.from("reviews").select("*", { count: "exact", head: true }).eq("store_id", storeId);
      pagination.setTotalCount(count || 0);
      const { data, error } = await supabase.from("reviews").select("*").eq("store_id", storeId).order("created_at", { ascending: false }).range(pagination.from, pagination.to);
      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar avaliações");
    } finally { setLoading(false); }
  };

  const openReply = (review: Review) => {
    setReplyingTo(review);
    setResponseText(review.store_response || "");
  };

  const submitResponse = async () => {
    if (!replyingTo) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("reviews").update({
        store_response: responseText.trim() || null,
        response_at: responseText.trim() ? new Date().toISOString() : null,
      }).eq("id", replyingTo.id);
      if (error) throw error;
      toast.success(responseText.trim() ? "Resposta enviada!" : "Resposta removida!");
      setReplyingTo(null);
      setResponseText("");
      loadReviews();
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar resposta");
    } finally { setSubmitting(false); }
  };

  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews : 0;
  const respondedCount = reviews.filter(r => r.store_response).length;
  const pendingCount = totalReviews - respondedCount;

  const ratingCounts = [5, 4, 3, 2, 1].map(rating => ({
    rating,
    count: reviews.filter(r => r.rating === rating).length,
    percentage: totalReviews > 0 ? (reviews.filter(r => r.rating === rating).length / totalReviews) * 100 : 0,
  }));

  const filteredReviews = reviews.filter(review => {
    const matchesSearch = review.customer_name.toLowerCase().includes(search.toLowerCase()) || (review.feedback?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesRating = filterRating === "all" || review.rating === parseInt(filterRating);
    const matchesResponse = filterResponse === "all" || (filterResponse === "responded" && review.store_response) || (filterResponse === "pending" && !review.store_response);
    return matchesSearch && matchesRating && matchesResponse;
  });

  const renderStars = (rating: number) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`h-3 w-3 ${star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
      ))}
    </div>
  );

  if (loading) {
    return <div className="space-y-3"><div className="grid grid-cols-4 gap-2">{[1,2,3,4].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div><Skeleton className="h-8" /></div>;
  }

  // ── Inline Reply View ──
  if (replyingTo) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border/40">
          <Button variant="ghost" size="sm" onClick={() => setReplyingTo(null)} className="h-7 w-7 p-0">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <p className="text-sm font-semibold">Responder Avaliação</p>
        </div>

        {/* Original Review */}
        <div className="bg-muted/40 p-3 rounded-lg space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium">{replyingTo.customer_name}</p>
            {renderStars(replyingTo.rating)}
          </div>
          {replyingTo.feedback && <p className="text-xs text-muted-foreground italic">"{replyingTo.feedback}"</p>}
          <p className="text-[10px] text-muted-foreground">{format(new Date(replyingTo.created_at), "dd/MM/yy HH:mm")}</p>
        </div>

        {/* Response */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Sua resposta</label>
          <Textarea placeholder="Escreva sua resposta ao cliente..." value={responseText} onChange={(e) => setResponseText(e.target.value)} rows={4} className="text-xs" />
          <p className="text-[10px] text-muted-foreground">Visível publicamente no cardápio</p>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={() => setReplyingTo(null)} className="h-7 text-xs">Cancelar</Button>
          <Button size="sm" onClick={submitResponse} disabled={submitting} className="gap-1.5 h-7 text-xs">
            {submitting ? "Enviando..." : <><Send className="w-3 h-3" /> {responseText.trim() ? "Enviar" : "Remover"}</>}
          </Button>
        </div>
      </div>
    );
  }

  // ── Main View ──
  return (
    <Tabs defaultValue="list" className="space-y-3">
      <TabsList className="grid w-full max-w-[200px] grid-cols-2 h-7">
        <TabsTrigger value="list" className="gap-1 text-[11px] h-6"><List className="w-3 h-3" /> Lista</TabsTrigger>
        <TabsTrigger value="analytics" className="gap-1 text-[11px] h-6"><BarChart3 className="w-3 h-3" /> Relatório</TabsTrigger>
      </TabsList>

      <TabsContent value="analytics">
        <ReviewsAnalyticsChart reviews={reviews} />
      </TabsContent>

      <TabsContent value="list" className="space-y-3">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-muted/30 rounded-lg p-2.5">
            <p className="text-[10px] text-muted-foreground">Média</p>
            <div className="flex items-center gap-1">
              <span className="text-sm font-bold">{averageRating.toFixed(1)}</span>
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            </div>
          </div>
          <div className="bg-muted/30 rounded-lg p-2.5">
            <p className="text-[10px] text-muted-foreground">Total</p>
            <span className="text-sm font-bold">{totalReviews}</span>
          </div>
          <div className="bg-muted/30 rounded-lg p-2.5">
            <p className="text-[10px] text-muted-foreground">Respondidas</p>
            <span className="text-sm font-bold text-green-600">{respondedCount}</span>
          </div>
          <div className="bg-muted/30 rounded-lg p-2.5">
            <p className="text-[10px] text-muted-foreground">Pendentes</p>
            <span className="text-sm font-bold text-amber-500">{pendingCount}</span>
          </div>
        </div>

        {/* Rating Distribution - compact */}
        <div className="bg-muted/20 rounded-lg p-2.5">
          <div className="space-y-0.5">
            {ratingCounts.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-2">
                <span className="w-5 text-[10px] font-medium text-muted-foreground">{rating}★</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 0.3, delay: (5 - rating) * 0.04 }}
                    className={`h-full ${rating >= 4 ? "bg-green-500" : rating === 3 ? "bg-yellow-500" : "bg-red-500"}`} />
                </div>
                <span className="w-6 text-[9px] text-muted-foreground text-right">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-[200px]">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
            <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-7 h-7 text-[11px]" />
          </div>
          <Select value={filterRating} onValueChange={setFilterRating}>
            <SelectTrigger className="w-[90px] h-7 text-[11px]"><SelectValue placeholder="Nota" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {[5,4,3,2,1].map(n => <SelectItem key={n} value={String(n)}>{n}★</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterResponse} onValueChange={setFilterResponse}>
            <SelectTrigger className="w-[100px] h-7 text-[11px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="pending">Pendentes</SelectItem>
              <SelectItem value="responded">Respondidas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Reviews List */}
        {filteredReviews.length === 0 ? (
          <div className="text-center py-6 bg-muted/20 rounded-lg">
            <MessageSquare className="w-6 h-6 mx-auto mb-1.5 text-muted-foreground opacity-40" />
            <p className="text-[11px] text-muted-foreground">
              {search || filterRating !== "all" || filterResponse !== "all" ? "Nenhuma encontrada" : "Nenhuma avaliação ainda"}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <AnimatePresence>
                {filteredReviews.map((review, index) => (
                  <motion.div key={review.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: index * 0.02 }}
                    className="bg-card border border-border/60 rounded-lg p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-primary text-[10px] font-bold">{review.customer_name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium truncate">{review.customer_name}</p>
                          <p className="text-[9px] text-muted-foreground">{format(new Date(review.created_at), "dd/MM/yy HH:mm")}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderStars(review.rating)}
                        {review.store_response ? (
                          <Badge variant="secondary" className="bg-green-500/10 text-green-600 text-[8px] h-4 px-1">✓</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 text-[8px] h-4 px-1">!</Badge>
                        )}
                      </div>
                    </div>

                    {review.feedback && <p className="text-[11px] text-muted-foreground mt-1.5 pl-9 line-clamp-2">"{review.feedback}"</p>}

                    {review.store_response && (
                      <div className="mt-1.5 ml-9 bg-primary/5 border border-primary/10 p-1.5 rounded">
                        <p className="text-[10px] text-primary font-medium flex items-center gap-0.5 mb-0.5"><Reply className="w-2.5 h-2.5" /> Resposta</p>
                        <p className="text-[11px] line-clamp-2">{review.store_response}</p>
                      </div>
                    )}

                    <div className="flex gap-1 mt-1.5 pl-9">
                      <Button variant="outline" size="sm" onClick={() => openReply(review)} className="h-6 text-[10px] gap-1 px-2">
                        <Reply className="w-2.5 h-2.5" /> {review.store_response ? "Editar" : "Responder"}
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <PaginationControls pagination={pagination} />
          </>
        )}
      </TabsContent>
    </Tabs>
  );
}
