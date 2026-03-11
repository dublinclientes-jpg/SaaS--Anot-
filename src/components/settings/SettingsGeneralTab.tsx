// Settings General Tab - Branding, QR Code, About
import { memo, useCallback } from 'react';
import { Store, QrCode, ImageIcon, Palette, Info, Download, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ImageUpload } from '@/components/ui/image-upload';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';


interface SettingsGeneralTabProps {
  settings: any;
  setSettings: (s: any) => void;
  getStatusLabel: () => string;
}

export default memo(function SettingsGeneralTab({ settings, setSettings, getStatusLabel }: SettingsGeneralTabProps) {
  const getStoreUrl = useCallback(() => {
    const slug = settings?.slug || settings?.id || '';
    return `${window.location.origin}/cardapio/${slug}`;
  }, [settings?.slug, settings?.id]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getStoreUrl());
      toast.success("Link copiado!");
    } catch {}
  };

  const downloadQRCode = () => {
    const svg = document.getElementById('settings-qr-code');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 512;
      canvas.height = 512;
      ctx?.drawImage(img, 0, 0, 512, 512);
      const link = document.createElement('a');
      link.download = `qrcode-${settings?.name || 'restaurante'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="space-y-4">
      {/* Preview Card */}
      <Card className="border-primary/15 bg-primary/5">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Store className="w-4 h-4 text-primary" />
            Prévia do Cardápio
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex items-center gap-3 p-3 bg-background rounded-lg border">
            <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Store className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm">{settings.name || "Nome do Restaurante"}</h3>
              <div className="flex items-center gap-2 text-xs mt-0.5">
                <span className={`flex items-center gap-1 ${getStatusLabel().includes("Aberto") ? 'text-emerald-600' : 'text-destructive'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${getStatusLabel().includes("Aberto") ? 'bg-emerald-500' : 'bg-destructive'}`} />
                  {getStatusLabel().includes("Aberto") ? "Aberto" : "Fechado"}
                </span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">
                  {String(settings.open_hour).padStart(2, "0")}h às {String(settings.close_hour).padStart(2, "0")}h
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* QR Code & Link */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            QR Code e Link
          </CardTitle>
          <CardDescription className="text-xs">Compartilhe o cardápio digital</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex gap-4 items-start">
            <div className="p-2 bg-background rounded-lg border flex-shrink-0">
              <QRCodeSVG id="settings-qr-code" value={getStoreUrl()} size={96} level="H" includeMargin />
            </div>
            <div className="flex-1 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Link do Cardápio</Label>
                <div className="flex gap-1.5">
                  <Input value={getStoreUrl()} readOnly className="text-xs h-8 bg-muted/50 font-mono" />
                  <Button variant="outline" size="icon" onClick={copyLink} className="h-8 w-8 flex-shrink-0" title="Copiar link">
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => window.open(getStoreUrl(), '_blank')} className="h-8 w-8 flex-shrink-0" title="Abrir">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={downloadQRCode} className="h-7 text-xs gap-1.5">
                <Download className="w-3.5 h-3.5" />
                Baixar QR Code
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logo */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" />
            Logo
          </CardTitle>
          <CardDescription className="text-xs">Imagem principal do seu restaurante</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="w-full max-w-[120px]">
            <ImageUpload value={settings.logo_url} onChange={(url) => setSettings({ ...settings, logo_url: url })} bucket="establishment-logos" folder={settings.id} aspectRatio="square" placeholder="Logo" />
          </div>
        </CardContent>
      </Card>

      {/* Banner Desktop */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" />
            Banner Desktop
          </CardTitle>
          <CardDescription className="text-xs">Imagem exibida no topo do cardápio em telas grandes (1600×600)</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ImageUpload value={settings.banner_url} onChange={(url) => setSettings({ ...settings, banner_url: url })} bucket="establishment-logos" folder={settings.id} aspectRatio="banner" placeholder="Banner Desktop" />
        </CardContent>
      </Card>

      {/* Banner Mobile */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" />
            Banner Mobile
          </CardTitle>
          <CardDescription className="text-xs">Imagem exibida no topo do cardápio em celulares (1080×405). Se não definido, usa o banner desktop.</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ImageUpload value={settings.banner_mobile_url} onChange={(url) => setSettings({ ...settings, banner_mobile_url: url })} bucket="establishment-logos" folder={settings.id} aspectRatio="banner" placeholder="Banner Mobile" />
        </CardContent>
      </Card>


      {/* Identity info - fixed brand */}
      <Card className="border-primary/15 bg-primary/5">
        <CardContent className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Palette className="w-3.5 h-3.5 text-primary" />
            <span>A identidade visual do cardápio é padronizada pela plataforma Anotô para garantir consistência e profissionalismo.</span>
          </div>
        </CardContent>
      </Card>

      {/* About Us */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            Sobre Nós
          </CardTitle>
          <CardDescription className="text-xs">Texto exibido na seção "Sobre" do seu cardápio</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <Textarea value={settings.about_us} onChange={(e) => setSettings({ ...settings, about_us: e.target.value })} className="text-xs min-h-[80px]" placeholder="Conte a história do seu restaurante..." rows={4} />
        </CardContent>
      </Card>
    </div>
  );
});
