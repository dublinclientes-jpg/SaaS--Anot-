import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import SettingsOperationTab from "@/components/settings/SettingsOperationTab";

export default function SettingsOperationPage() {
  const { settings, setSettings, getStatusLabel } = useOutletContext<SettingsOutletContext>();
  return <SettingsOperationTab settings={settings} setSettings={setSettings} getStatusLabel={getStatusLabel} />;
}
