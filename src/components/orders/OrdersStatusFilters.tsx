// Orders Status Filters - Extracted from OrdersPage
import { memo, useState } from 'react';
import { Filter, Calendar as CalendarIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/shared/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface StatusFilterOption {
  value: string;
  label: string;
  activeColor: string;
  inactiveColor: string;
}

interface OrdersStatusFiltersProps {
  filter: string;
  onFilterChange: (value: string) => void;
  periodFilter: string;
  onPeriodFilterChange: (value: string) => void;
  customDateStart: Date | null;
  customDateEnd: Date | null;
  onCustomDateStartChange: (date: Date | null) => void;
  onCustomDateEndChange: (date: Date | null) => void;
  orderCounts: Record<string, number>;
}

const filterOptions: StatusFilterOption[] = [
  { value: "active", label: "Ativos", activeColor: "bg-green-500 text-white", inactiveColor: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { value: "pending", label: "Pendentes", activeColor: "bg-yellow-500 text-white", inactiveColor: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  { value: "completed", label: "Concluídos", activeColor: "bg-green-500 text-white", inactiveColor: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
];

const periodOptions = [
  { value: "day", label: "Hoje" },
  { value: "week", label: "Esta Semana" },
  { value: "month", label: "Este Mês" },
  { value: "year", label: "Este Ano" },
  { value: "custom", label: "Período Personalizado" },
];

export const OrdersStatusFilters = memo(function OrdersStatusFilters({
  filter,
  onFilterChange,
  periodFilter,
  onPeriodFilterChange,
  customDateStart,
  customDateEnd,
  onCustomDateStartChange,
  onCustomDateEndChange,
  orderCounts,
}: OrdersStatusFiltersProps) {
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState<"start" | "end" | null>(null);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {filterOptions.map(f => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={cn(
              "px-4 py-2 text-sm md:px-3 md:py-1 md:text-xs rounded-lg font-medium shadow-sm",
              filter === f.value ? f.activeColor : f.inactiveColor
            )}
          >
            {f.label}
            <span className="ml-1.5 opacity-80">{orderCounts[f.value] ?? 0}</span>
          </button>
        ))}

        <div className="relative ml-auto">
          <button
            onClick={() => {
              if (showPeriodMenu) { setShowPeriodMenu(false); setShowDatePicker(null); }
              else { setShowPeriodMenu(true); }
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-sm md:px-3 md:py-1 md:text-xs rounded-lg bg-muted/80 font-medium"
          >
            <Filter className="w-3.5 h-3.5" />
            Filtrar
          </button>

          {showPeriodMenu && !showDatePicker && (
            <div className="absolute right-0 top-full mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 min-w-[180px] py-1">
              {periodOptions.map(p => (
                <button
                  key={p.value}
                  onClick={() => {
                    if (p.value === "custom") {
                      onCustomDateStartChange(null); onCustomDateEndChange(null);
                      onPeriodFilterChange(p.value); setShowDatePicker("start");
                    } else {
                      onPeriodFilterChange(p.value); setShowPeriodMenu(false);
                      setShowDatePicker(null); onCustomDateStartChange(null); onCustomDateEndChange(null);
                    }
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors",
                    periodFilter === p.value && "bg-muted font-medium"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showDatePicker && (
        <Card className="border-border/40 p-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                {showDatePicker === "start" ? "Selecione a Data Inicial" : "Selecione a Data Final"}
              </p>
              <button onClick={() => { setShowDatePicker(null); setShowPeriodMenu(false); }} className="text-xs text-muted-foreground hover:text-foreground">Cancelar</button>
            </div>
            {customDateStart && showDatePicker === "end" && (
              <p className="text-xs text-muted-foreground">De: {format(customDateStart, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
            )}
            <div className="flex justify-center">
              <Calendar
                mode="single"
                selected={showDatePicker === "start" ? customDateStart || undefined : customDateEnd || undefined}
                onSelect={(date) => {
                  if (date) {
                    if (showDatePicker === "start") { onCustomDateStartChange(date); setShowDatePicker("end"); }
                    else { onCustomDateEndChange(date); setShowDatePicker(null); setShowPeriodMenu(false); }
                  }
                }}
                locale={ptBR}
                disabled={(date) => showDatePicker === "end" && customDateStart ? date < customDateStart : false}
                className="rounded-md border"
              />
            </div>
          </div>
        </Card>
      )}

      {periodFilter !== "day" && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            <CalendarIcon className="w-3 h-3 mr-1" />
            {periodFilter === "week" && "Esta Semana"}
            {periodFilter === "month" && "Este Mês"}
            {periodFilter === "year" && "Este Ano"}
            {periodFilter === "custom" && customDateStart && customDateEnd &&
              `${format(customDateStart, "dd/MM/yyyy", { locale: ptBR })} - ${format(customDateEnd, "dd/MM/yyyy", { locale: ptBR })}`
            }
          </Badge>
          <button onClick={() => { onPeriodFilterChange("day"); onCustomDateStartChange(null); onCustomDateEndChange(null); }} className="text-xs text-muted-foreground hover:text-foreground">Limpar</button>
        </div>
      )}
    </>
  );
});
