import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import SettingsDeliveryTab from "@/components/settings/SettingsDeliveryTab";

export default function SettingsDeliveryPage() {
  const { settings, setSettings } = useOutletContext<SettingsOutletContext>();
  return <SettingsDeliveryTab settings={settings} setSettings={setSettings} />;
}
