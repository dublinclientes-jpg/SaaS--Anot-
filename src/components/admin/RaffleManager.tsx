import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trophy, Users, Calendar, Play, X, Sparkles, 
  Filter, Minus, Plus, CalendarDays, History, Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { formatPhone } from "@/shared/lib/formatters";
import { toast } from "sonner";
// canvas-confetti is lazy-loaded to avoid 30KB in the main bundle
const loadConfetti = () => import("canvas-confetti").then(m => m.default);
import { format, startOfDay, endOfDay, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/shared/lib/utils";
import { DateRange } from "react-day-picker";

interface Participant {
  id: string;
  name: string;
  phone: string;
  total_orders: number;
  last_order_at: string | null;
}

interface RaffleHistoryEntry {
  id: string;
  winners: { name: string; phone: string }[];
  participants_count: number;
  winners_count: number;
  period_filter: string;
  created_at: string;
}

interface RaffleManagerProps {
  storeId: string;
}

export function RaffleManager({ storeId }: RaffleManagerProps) {
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [winnersCount, setWinnersCount] = useState(1);
  const [countdownStart, setCountdownStart] = useState(5);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [winners, setWinners] = useState<Participant[]>([]);
  const [raffleComplete, setRaffleComplete] = useState(false);
  const [isYellow, setIsYellow] = useState(false);
  const [history, setHistory] = useState<RaffleHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Date filters
  const [specificDate, setSpecificDate] = useState<Date | undefined>(undefined);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

  useEffect(() => {
    if (storeId) {
      loadParticipants();
      loadHistory();
    }
  }, [storeId]);

  const loadParticipants = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("customer_name, customer_phone, created_at")
        .eq("store_id", storeId)
        .neq("status", "canceled")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const customerMap = new Map<string, Participant>();
      (data || []).forEach((order) => {
        const phone = order.customer_phone;
        if (!customerMap.has(phone)) {
          customerMap.set(phone, {
            id: phone,
            name: order.customer_name,
            phone: phone,
            total_orders: 1,
            last_order_at: order.created_at,
          });
        } else {
          const existing = customerMap.get(phone)!;
          existing.total_orders += 1;
          if (!existing.last_order_at || new Date(order.created_at) > new Date(existing.last_order_at)) {
            existing.last_order_at = order.created_at;
          }
        }
      });

      setParticipants(Array.from(customerMap.values()));
    } catch (error) {
      console.error("Error loading participants:", error);
      toast.error("Erro ao carregar participantes");
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from("raffle_history")
        .select("*")
        .eq("store_id", storeId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setHistory((data || []).map((h: any) => ({
        id: h.id,
        winners: h.winners as { name: string; phone: string }[],
        participants_count: h.participants_count,
        winners_count: h.winners_count,
        period_filter: h.period_filter,
        created_at: h.created_at,
      })));
    } catch (error) {
      console.error("Error loading raffle history:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const saveToHistory = async (selectedWinners: Participant[]) => {
    try {
      const { error } = await supabase.from("raffle_history").insert({
        store_id: storeId,
        winners: selectedWinners.map(w => ({ name: w.name, phone: w.phone })),
        participants_count: filteredParticipants.length,
        winners_count: selectedWinners.length,
        period_filter: periodFilter,
      });
      if (error) throw error;
      loadHistory();
    } catch (error) {
      console.error("Error saving raffle history:", error);
    }
  };

  const deleteHistoryEntry = async (id: string) => {
    try {
      const { error } = await supabase
        .from("raffle_history")
        .delete()
        .eq("id", id);
      if (error) throw error;
      setHistory(prev => prev.filter(h => h.id !== id));
      toast.success("Registro removido");
    } catch (error) {
      console.error("Error deleting raffle history:", error);
      toast.error("Erro ao remover registro");
    }
  };

  const getFilteredParticipants = useCallback(() => {
    if (periodFilter === "all") return participants;

    const now = new Date();
    return participants.filter((p) => {
      if (!p.last_order_at) return false;
      const lastOrder = new Date(p.last_order_at);

      switch (periodFilter) {
        case "7days":
          return Math.floor((now.getTime() - lastOrder.getTime()) / (1000 * 60 * 60 * 24)) <= 7;
        case "30days":
          return Math.floor((now.getTime() - lastOrder.getTime()) / (1000 * 60 * 60 * 24)) <= 30;
        case "1year":
          return Math.floor((now.getTime() - lastOrder.getTime()) / (1000 * 60 * 60 * 24)) <= 365;
        case "specific":
          if (!specificDate) return true;
          return isWithinInterval(lastOrder, {
            start: startOfDay(specificDate),
            end: endOfDay(specificDate),
          });
        case "range":
          if (!dateRange?.from) return true;
          const rangeEnd = dateRange.to || dateRange.from;
          return isWithinInterval(lastOrder, {
            start: startOfDay(dateRange.from),
            end: endOfDay(rangeEnd),
          });
        default:
          return true;
      }
    });
  }, [participants, periodFilter, specificDate, dateRange]);

  const filteredParticipants = getFilteredParticipants();

  const startRaffle = () => {
    if (filteredParticipants.length < winnersCount) {
      toast.error(`Precisa de pelo menos ${winnersCount} participantes`);
      return;
    }

    setShowFullscreen(true);
    setRaffleComplete(false);
    setWinners([]);
    setCurrentNumber(countdownStart);
    setIsYellow(false);
  };

  const launchBalloons = async () => {
    const confetti = await loadConfetti();
    const duration = 3000;
    const end = Date.now() + duration;
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#ff69b4'];

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.8 },
        colors,
        shapes: ['circle'],
        scalar: 2,
        drift: 0,
        gravity: 0.5,
        zIndex: 99999,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.8 },
        colors,
        shapes: ['circle'],
        scalar: 2,
        drift: 0,
        gravity: 0.5,
        zIndex: 99999,
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    // Initial burst
    confetti({
      particleCount: 100,
      spread: 100,
      origin: { y: 0.6 },
      colors,
      shapes: ['circle'],
      scalar: 2.5,
      zIndex: 99999,
    });

    frame();
  };

  // Color flashing effect
  useEffect(() => {
    if (!showFullscreen || raffleComplete) return;
    const colorInterval = setInterval(() => {
      setIsYellow((prev) => !prev);
    }, 500);
    return () => clearInterval(colorInterval);
  }, [showFullscreen, raffleComplete]);

  // Countdown logic
  useEffect(() => {
    if (!showFullscreen || currentNumber === null || raffleComplete) return;

    if (currentNumber > 0) {
      const timer = setTimeout(() => {
        setCurrentNumber((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    } else if (currentNumber === 0) {
      const shuffled = [...filteredParticipants].sort(() => Math.random() - 0.5);
      const selectedWinners = shuffled.slice(0, winnersCount);
      setWinners(selectedWinners);
      setRaffleComplete(true);
      // Small delay to ensure the DOM is rendered before confetti
      setTimeout(() => {
        launchBalloons();
      }, 100);
      // Save to history
      saveToHistory(selectedWinners);
    }
  }, [showFullscreen, currentNumber, raffleComplete]);

  const closeFullscreen = () => {
    setShowFullscreen(false);
    setCurrentNumber(null);
    setWinners([]);
    setRaffleComplete(false);
  };

  const getPeriodLabel = (filter: string) => {
    switch (filter) {
      case "7days": return "7 dias";
      case "30days": return "30 dias";
      case "1year": return "1 ano";
      case "specific": return "Data específica";
      case "range": return "Período";
      default: return "Todos";
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-sm font-semibold flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-yellow-500" />
          Sorteio de Clientes
        </h2>
        <p className="text-[11px] text-muted-foreground">
          Selecione clientes e realize sorteios
        </p>
      </div>

      {/* Filters & Settings */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* Period Filter */}
        <div className="space-y-3 p-4 bg-card border border-border rounded-lg">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Label className="text-sm font-medium">Período de Pedidos</Label>
          </div>
          <Select 
            value={periodFilter} 
            onValueChange={(value) => {
              setPeriodFilter(value);
              if (value !== "specific") setSpecificDate(undefined);
              if (value !== "range") setDateRange(undefined);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os pedidos</SelectItem>
              <SelectItem value="7days">Últimos 7 dias</SelectItem>
              <SelectItem value="30days">Últimos 30 dias</SelectItem>
              <SelectItem value="1year">Último ano</SelectItem>
              <SelectItem value="specific">Data específica</SelectItem>
              <SelectItem value="range">Período personalizado</SelectItem>
            </SelectContent>
          </Select>

          {periodFilter === "specific" && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Selecione a data</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !specificDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {specificDate ? format(specificDate, "dd/MM/yyyy", { locale: ptBR }) : "Escolha uma data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={specificDate}
                    onSelect={setSpecificDate}
                    locale={ptBR}
                    disabled={(date) => date > new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {periodFilter === "range" && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Selecione o período</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dateRange?.from && "text-muted-foreground"
                    )}
                  >
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })} -{" "}
                          {format(dateRange.to, "dd/MM/yyyy", { locale: ptBR })}
                        </>
                      ) : (
                        format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })
                      )
                    ) : (
                      "Escolha o período"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="range"
                    selected={dateRange}
                    onSelect={setDateRange}
                    locale={ptBR}
                    numberOfMonths={2}
                    disabled={(date) => date > new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm">
            <Users className="w-4 h-4 text-primary" />
            <span className="font-medium">{filteredParticipants.length}</span>
            <span className="text-muted-foreground">participantes elegíveis</span>
          </div>
        </div>

        {/* Raffle Settings */}
        <div className="space-y-4 p-4 bg-card border border-border rounded-lg">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-muted-foreground" />
            <Label className="text-sm font-medium">Configurações do Sorteio</Label>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Quantidade de Ganhadores</Label>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setWinnersCount(Math.max(1, winnersCount - 1))}
                disabled={winnersCount <= 1}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-2xl font-bold w-12 text-center">{winnersCount}</span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setWinnersCount(Math.min(10, winnersCount + 1))}
                disabled={winnersCount >= 10}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">
              Começar a contar de: <span className="font-bold text-foreground">{countdownStart}</span>
            </Label>
            <Slider
              value={[countdownStart]}
              onValueChange={(v) => setCountdownStart(v[0])}
              min={3}
              max={15}
              step={1}
              className="py-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>3</span>
              <span>15</span>
            </div>
          </div>
        </div>
      </div>

      {/* Participants + Start */}
      <div className="flex items-center justify-between bg-card border border-border rounded-lg p-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-lg font-bold text-primary">{filteredParticipants.length}</span>
          <span className="text-xs text-muted-foreground">participantes</span>
        </div>
        <Button
          size="sm"
          className="gap-2"
          onClick={startRaffle}
          disabled={loading || filteredParticipants.length < winnersCount}
        >
          <Play className="w-4 h-4" />
          Iniciar Sorteio
        </Button>
      </div>

      {/* ── Raffle History ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Histórico de Sorteios</h3>
          {history.length > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {history.length}
            </Badge>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
            <Trophy className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Nenhum sorteio realizado ainda</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="bg-card border border-border rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5 text-yellow-500" />
                    <span className="text-xs font-medium">
                      {format(new Date(entry.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                      {entry.participants_count} participantes • {getPeriodLabel(entry.period_filter)}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteHistoryEntry(entry.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  {entry.winners.map((winner, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 rounded-md px-2.5 py-1.5"
                    >
                      <div className="w-5 h-5 rounded-full bg-gradient-to-r from-yellow-500 to-amber-500 flex items-center justify-center text-[10px] font-black text-white">
                        {idx + 1}
                      </div>
                      <span className="text-xs font-medium">{winner.name}</span>
                      <span className="text-[10px] text-muted-foreground ml-auto">
                        {formatPhone(winner.phone)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Raffle Modal — rendered via portal */}
      {createPortal(
        <AnimatePresence>
          {showFullscreen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[9999]"
              style={{ backgroundColor: isYellow ? "#FEF08A" : "#FFFFFF", pointerEvents: "auto" }}
              onClick={(e) => {
                // Prevent the container from swallowing clicks
                e.stopPropagation();
              }}
            >
              {/* Close Button */}
              <button
                type="button"
                className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-black/10 hover:bg-black/20 cursor-pointer select-none"
                style={{ zIndex: 100001, pointerEvents: "auto", position: "absolute" }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  closeFullscreen();
                }}
              >
                <X className="w-6 h-6 pointer-events-none" />
              </button>

              <div className="h-full flex flex-col items-center justify-center p-8">
                {!raffleComplete ? (
                  <motion.div
                    key={currentNumber}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="text-center"
                  >
                    <motion.span
                      className="text-[20rem] font-black leading-none text-black"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 0.5 }}
                    >
                      {currentNumber}
                    </motion.span>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center space-y-8 max-w-2xl w-full"
                  >
                    <motion.div
                      initial={{ y: -20 }}
                      animate={{ y: 0 }}
                      className="flex items-center justify-center gap-3"
                    >
                      <Trophy className="w-16 h-16 text-yellow-500" />
                      <h1 className="text-5xl font-black text-black">
                        {winners.length === 1 ? "VENCEDOR!" : "VENCEDORES!"}
                      </h1>
                      <Trophy className="w-16 h-16 text-yellow-500" />
                    </motion.div>

                    <div className="space-y-4">
                      {winners.map((winner, index) => (
                        <motion.div
                          key={winner.id}
                          initial={{ x: -100, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: index * 0.3 }}
                          className="bg-gradient-to-r from-yellow-400 to-orange-400 p-6 rounded-2xl shadow-2xl"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl font-black text-yellow-600">
                              {index + 1}º
                            </div>
                            <div className="text-left text-white">
                              <p className="text-3xl font-bold">{winner.name}</p>
                              <p className="text-xl opacity-90">{formatPhone(winner.phone)}</p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: winners.length * 0.3 + 0.5 }}
                      style={{ position: "relative", zIndex: 100001, pointerEvents: "auto" }}
                    >
                      <button
                        type="button"
                        className="mt-8 h-14 px-12 text-lg bg-white hover:bg-gray-100 text-black rounded-md border border-border font-medium cursor-pointer select-none"
                        style={{ zIndex: 100001, pointerEvents: "auto", position: "relative" }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          closeFullscreen();
                        }}
                      >
                        Fechar
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
