import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import SettingsGeneralTab from "@/components/settings/SettingsGeneralTab";

export default function SettingsGeneralPage() {
  const { settings, setSettings, getStatusLabel } = useOutletContext<SettingsOutletContext>();
  return <SettingsGeneralTab settings={settings} setSettings={setSettings} getStatusLabel={getStatusLabel} />;
}
