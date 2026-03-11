// Settings Operation Tab - Status, Schedule, Management Mode, Estimated Times
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import WeeklyScheduleEditor from "@/components/admin/WeeklyScheduleEditor";
import { Clock, ClipboardList, Timer } from "lucide-react";

interface SettingsOperationTabProps {
  settings: any;
  setSettings: (s: any) => void;
  getStatusLabel: () => string;
}

export default function SettingsOperationTab({ settings, setSettings, getStatusLabel }: SettingsOperationTabProps) {
  return (
    <div className="space-y-4">
      {/* Status */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />Status da Loja</CardTitle>
          <CardDescription className="text-xs">Controle quando sua loja está aberta</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="p-2.5 rounded-lg bg-muted/50 text-center border border-border/50">
            <span className="text-xs font-medium">{getStatusLabel()}</span>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Controle Manual</Label>
            <Select
              value={settings.is_open_override === null ? "auto" : settings.is_open_override ? "open" : "closed"}
              onValueChange={(value) => setSettings({ ...settings, is_open_override: value === "auto" ? null : value === "open" })}
            >
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto" className="text-xs">🕐 Automático (por horário)</SelectItem>
                <SelectItem value="open" className="text-xs">🟢 Sempre Aberto</SelectItem>
                <SelectItem value="closed" className="text-xs">🔴 Sempre Fechado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Horários */}
      <WeeklyScheduleEditor schedule={settings.schedule} onChange={(schedule) => setSettings({ ...settings, schedule })} />

      {/* Modo de Gestão */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><ClipboardList className="w-4 h-4 text-primary" />Modo de Gestão</CardTitle>
          <CardDescription className="text-xs">Como os pedidos são exibidos na cozinha</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              className={`p-3 rounded-lg border-2 text-left transition-all ${settings.use_comanda_mode ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40'}`}
              onClick={() => setSettings({ ...settings, use_comanda_mode: true })}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center ${settings.use_comanda_mode ? 'border-primary' : 'border-muted-foreground'}`}>
                  {settings.use_comanda_mode && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </div>
                <span className="font-medium text-xs">🎯 Comandas</span>
              </div>
              <p className="text-[10px] text-muted-foreground ml-5">Organizado por status (recomendado)</p>
            </button>
            <button
              type="button"
              className={`p-3 rounded-lg border-2 text-left transition-all ${!settings.use_comanda_mode ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40'}`}
              onClick={() => setSettings({ ...settings, use_comanda_mode: false })}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center ${!settings.use_comanda_mode ? 'border-primary' : 'border-muted-foreground'}`}>
                  {!settings.use_comanda_mode && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </div>
                <span className="font-medium text-xs">📋 Simples</span>
              </div>
              <p className="text-[10px] text-muted-foreground ml-5">Lista direta de pedidos</p>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Tempos */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Timer className="w-4 h-4 text-primary" />Tempos Estimados</CardTitle>
          <CardDescription className="text-xs">Tempos exibidos ao cliente no cardápio</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Preparo (min)</Label>
              <Input type="number" min={1} max={180} value={settings.estimated_prep_time} onChange={(e) => setSettings({ ...settings, estimated_prep_time: parseInt(e.target.value) || 0 })} className="h-8 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Entrega (min)</Label>
              <Input type="number" min={1} max={180} value={settings.estimated_delivery_time} onChange={(e) => setSettings({ ...settings, estimated_delivery_time: parseInt(e.target.value) || 0 })} className="h-8 text-xs" />
            </div>
          </div>
          <div className="p-2 rounded-lg bg-muted/40 text-xs text-muted-foreground flex gap-4 border border-border/30">
            <span>🏠 Retirada: ~{settings.estimated_prep_time}min</span>
            <span>🛵 Delivery: ~{settings.estimated_prep_time + settings.estimated_delivery_time}min</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
