// Settings Delivery Tab - Fees, Areas, Payment Methods
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DeliveryAreasManager } from "@/components/admin/DeliveryAreasManager";
import { PaymentMethodsManager } from "@/components/admin/PaymentMethodsManager";
import { DollarSign, MapPin } from "lucide-react";

interface SettingsDeliveryTabProps {
  settings: any;
  setSettings: (s: any) => void;
}

export default function SettingsDeliveryTab({ settings, setSettings }: SettingsDeliveryTabProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><DollarSign className="w-4 h-4 text-primary" />Taxas e Valores</CardTitle>
          <CardDescription className="text-xs">Configure taxa de entrega e pedido mínimo</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Taxa de Entrega (R$)</Label>
              <Input type="number" min={0} step={0.5} value={settings.delivery_fee} onChange={(e) => setSettings({ ...settings, delivery_fee: parseFloat(e.target.value) || 0 })} className="h-8 text-xs" placeholder="5.00" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Pedido Mínimo (R$)</Label>
              <Input type="number" min={0} step={1} value={settings.min_order_value} onChange={(e) => setSettings({ ...settings, min_order_value: parseFloat(e.target.value) || 0 })} className="h-8 text-xs" placeholder="0.00" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" />Áreas de Entrega</CardTitle>
          <CardDescription className="text-xs">Defina bairros/regiões e taxas por área</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <DeliveryAreasManager storeId={settings.id} />
        </CardContent>
      </Card>

      <PaymentMethodsManager storeId={settings.id} />
    </div>
  );
}
