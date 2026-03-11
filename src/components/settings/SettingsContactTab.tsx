// Settings Contact Tab - Store data, location
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MaskedInput } from "@/components/ui/masked-input";
import { Store, MapPin } from "lucide-react";

interface SettingsContactTabProps {
  settings: any;
  setSettings: (s: any) => void;
}

export default function SettingsContactTab({ settings, setSettings }: SettingsContactTabProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Store className="w-4 h-4 text-primary" />Dados do Restaurante</CardTitle>
          <CardDescription className="text-xs">Informações de contato e redes sociais</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Nome do Restaurante</Label>
            <Input value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} className="h-8 text-xs" placeholder="Meu Restaurante" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Telefone</Label>
              <MaskedInput value={settings.phone} onValueChange={(raw) => setSettings({ ...settings, phone: raw })} maskType="phone" className="h-8 text-xs" showSuccessState={false} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">WhatsApp</Label>
              <MaskedInput value={settings.whatsapp} onValueChange={(raw) => setSettings({ ...settings, whatsapp: raw })} maskType="whatsapp" className="h-8 text-xs" showSuccessState={false} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Instagram</Label>
              <Input value={settings.instagram} onChange={(e) => setSettings({ ...settings, instagram: e.target.value })} className="h-8 text-xs" placeholder="@meurestaurante" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Chave PIX</Label>
              <Input value={settings.pix_key} onChange={(e) => setSettings({ ...settings, pix_key: e.target.value })} className="h-8 text-xs" placeholder="CPF, CNPJ, e-mail ou chave" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" />Localização</CardTitle>
          <CardDescription className="text-xs">Endereço e link do Google Maps</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Endereço</Label>
            <Textarea value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="text-xs min-h-[48px]" placeholder="Rua, número - Bairro" rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Link Google Maps</Label>
            <Input value={settings.google_maps_link} onChange={(e) => setSettings({ ...settings, google_maps_link: e.target.value })} className="h-8 text-xs" placeholder="https://maps.google.com/..." />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
