// Reviews Analytics Chart - Monthly Evolution (Compact Apple-style)
import { useState, useMemo } from "react";
import { 
  TrendingUp, TrendingDown, Minus, Calendar,
  Star, Users, MessageSquare, ArrowUp, ArrowDown
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Legend
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval, parseISO, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Review {
  id: string;
  rating: number;
  feedback: string | null;
  store_response: string | null;
  created_at: string;
}

interface ReviewsAnalyticsChartProps {
  reviews: Review[];
}

export function ReviewsAnalyticsChart({ reviews }: ReviewsAnalyticsChartProps) {
  const [period, setPeriod] = useState<string>("6");

  const monthlyData = useMemo(() => {
    const months = parseInt(period);
    const now = new Date();
    const intervals = eachMonthOfInterval({
      start: subMonths(startOfMonth(now), months - 1),
      end: endOfMonth(now)
    });

    return intervals.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      const monthReviews = reviews.filter(r => {
        const reviewDate = parseISO(r.created_at);
        return isWithinInterval(reviewDate, { start: monthStart, end: monthEnd });
      });

      const totalRating = monthReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = monthReviews.length > 0 ? totalRating / monthReviews.length : 0;
      const respondedCount = monthReviews.filter(r => r.store_response).length;
      const responseRate = monthReviews.length > 0 
        ? (respondedCount / monthReviews.length) * 100 
        : 0;

      return {
        month: format(monthStart, "MMM/yy", { locale: ptBR }),
        fullMonth: format(monthStart, "MMMM 'de' yyyy", { locale: ptBR }),
        count: monthReviews.length,
        avgRating: Number(avgRating.toFixed(2)),
        responseRate: Number(responseRate.toFixed(0)),
        rating5: monthReviews.filter(r => r.rating === 5).length,
        rating4: monthReviews.filter(r => r.rating === 4).length,
        rating3: monthReviews.filter(r => r.rating === 3).length,
        rating2: monthReviews.filter(r => r.rating === 2).length,
        rating1: monthReviews.filter(r => r.rating === 1).length,
      };
    });
  }, [reviews, period]);

  const comparison = useMemo(() => {
    if (monthlyData.length < 2) return null;
    const current = monthlyData[monthlyData.length - 1];
    const previous = monthlyData[monthlyData.length - 2];
    const ratingDiff = current.avgRating - previous.avgRating;
    const countDiff = current.count - previous.count;
    const responseDiff = current.responseRate - previous.responseRate;
    return {
      current, previous, ratingDiff, countDiff, responseDiff,
      ratingTrend: ratingDiff > 0 ? "up" : ratingDiff < 0 ? "down" : "stable",
      countTrend: countDiff > 0 ? "up" : countDiff < 0 ? "down" : "stable",
    };
  }, [monthlyData]);

  const getTrendIcon = (trend: string) => {
    if (trend === "up") return <TrendingUp className="w-3.5 h-3.5 text-green-500" />;
    if (trend === "down") return <TrendingDown className="w-3.5 h-3.5 text-red-500" />;
    return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
  };

  const getTrendColor = (trend: string) => {
    if (trend === "up") return "text-green-500";
    if (trend === "down") return "text-red-500";
    return "text-muted-foreground";
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-popover border border-border rounded-lg p-2.5 shadow-lg text-xs">
          <p className="font-semibold mb-1.5">{data.fullMonth}</p>
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Média:</span>
              <span className="font-medium flex items-center gap-0.5">
                {data.avgRating.toFixed(1)}
                <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Total:</span>
              <span className="font-medium">{data.count}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Respondidas:</span>
              <span className="font-medium">{data.responseRate}%</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const ratingColors = {
    rating5: "#22c55e",
    rating4: "#84cc16",
    rating3: "#eab308",
    rating2: "#f97316",
    rating1: "#ef4444",
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          Evolução das Avaliações
        </p>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[130px] h-7 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">3 meses</SelectItem>
            <SelectItem value="6">6 meses</SelectItem>
            <SelectItem value="12">12 meses</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Comparison Cards - Compact */}
      {comparison && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-card border border-border rounded-lg p-2.5">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] text-muted-foreground">Média</span>
              {getTrendIcon(comparison.ratingTrend)}
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold">{comparison.current.avgRating.toFixed(1)}</span>
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            </div>
            <p className={`text-[10px] mt-0.5 ${getTrendColor(comparison.ratingTrend)}`}>
              {comparison.ratingDiff !== 0 
                ? `${comparison.ratingDiff > 0 ? "+" : ""}${comparison.ratingDiff.toFixed(1)} vs anterior`
                : "Estável"
              }
            </p>
          </div>

          <div className="bg-card border border-border rounded-lg p-2.5">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] text-muted-foreground">Avaliações</span>
              {getTrendIcon(comparison.countTrend)}
            </div>
            <span className="text-lg font-bold">{comparison.current.count}</span>
            <p className={`text-[10px] mt-0.5 ${getTrendColor(comparison.countTrend)}`}>
              {comparison.countDiff !== 0
                ? `${comparison.countDiff > 0 ? "+" : ""}${comparison.countDiff} vs anterior`
                : "Estável"
              }
            </p>
          </div>

          <div className="bg-card border border-border rounded-lg p-2.5">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] text-muted-foreground">Respostas</span>
              <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <span className="text-lg font-bold">{comparison.current.responseRate}%</span>
            <p className={`text-[10px] mt-0.5 ${comparison.responseDiff >= 0 ? "text-green-500" : "text-red-500"}`}>
              {comparison.responseDiff !== 0
                ? `${comparison.responseDiff > 0 ? "+" : ""}${comparison.responseDiff}% vs anterior`
                : "Estável"
              }
            </p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="bg-card border border-border rounded-lg p-3">
        <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          Nota Média
        </p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} className="text-muted-foreground" />
              <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 10 }} className="text-muted-foreground" />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" dataKey="avgRating" stroke="hsl(var(--primary))" strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 3 }}
                activeDot={{ r: 5, strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        <div className="bg-card border border-border rounded-lg p-3">
          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Quantidade/Mês
          </p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" allowDecimals={false} />
                <Tooltip 
                  formatter={(value: number) => [`${value}`, 'Total']}
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]}>
                  {monthlyData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={index === monthlyData.length - 1 ? "hsl(var(--primary))" : "hsl(var(--primary) / 0.5)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-3">
          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5" />
            Distribuição/Nota
          </p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} stackOffset="expand">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} className="text-muted-foreground" />
                <Tooltip 
                  formatter={(value: number, name: string) => [`${value}`, `${name.replace('rating', '')}★`]}
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '11px' }}
                />
                <Legend formatter={(v) => `${v.replace('rating', '')}★`} wrapperStyle={{ fontSize: '10px' }} />
                <Bar dataKey="rating5" stackId="a" fill={ratingColors.rating5} />
                <Bar dataKey="rating4" stackId="a" fill={ratingColors.rating4} />
                <Bar dataKey="rating3" stackId="a" fill={ratingColors.rating3} />
                <Bar dataKey="rating2" stackId="a" fill={ratingColors.rating2} />
                <Bar dataKey="rating1" stackId="a" fill={ratingColors.rating1} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
