import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import SettingsCustomizeTab from "@/components/settings/SettingsCustomizeTab";

export default function SettingsCustomizePage() {
  const { settings, setSettings, syncCustomColor, setSyncCustomColor, setSidebarColorPreview } = useOutletContext<SettingsOutletContext>();
  return (
    <SettingsCustomizeTab
      settings={settings}
      setSettings={setSettings}
      syncCustomColor={syncCustomColor}
      onSyncCustomColorChange={setSyncCustomColor}
      onSidebarColorPreview={setSidebarColorPreview}
    />
  );
}
