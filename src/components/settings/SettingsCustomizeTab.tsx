// Settings Customize Tab - Sidebar color theme
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MenuThemeSelector } from "@/components/admin/MenuThemeSelector";
import { PanelLeft } from "lucide-react";

interface SettingsCustomizeTabProps {
  settings: any;
  setSettings: (s: any) => void;
  syncCustomColor?: boolean;
  onSyncCustomColorChange?: (sync: boolean) => void;
  onSidebarColorPreview?: (color: string | null) => void;
}

export default function SettingsCustomizeTab({ settings, setSettings, onSidebarColorPreview }: SettingsCustomizeTabProps) {

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><PanelLeft className="w-4 h-4 text-primary" />Tema Visual</CardTitle>
          <CardDescription className="text-xs">Altera a cor do menu lateral e do cardápio digital</CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <MenuThemeSelector
            value={settings.sidebar_color}
            onChange={(color) => {
              setSettings({ ...settings, sidebar_color: color });
              onSidebarColorPreview?.(color);
            }}
            syncCustomColor={false}
            onSyncCustomColorChange={() => {}}
            storeName={settings.name}
            storeLogo={settings.logo_url}
          />
        </CardContent>
      </Card>
    </div>
  );
}
