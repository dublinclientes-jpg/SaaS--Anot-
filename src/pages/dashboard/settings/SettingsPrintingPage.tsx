import { useOutletContext } from "react-router-dom";
import type { SettingsOutletContext } from "@/pages/dashboard/SettingsPage";
import { PrintNodeSettings } from "@/components/admin/PrintNodeSettings";
import { PrintJobHistory } from "@/components/admin/PrintJobHistory";

export default function SettingsPrintingPage() {
  const { settings, setSettings } = useOutletContext<SettingsOutletContext>();
  return (
    <div className="space-y-3">
      <PrintNodeSettings
        storeId={settings.id}
        printerId={settings.printnode_printer_id}
        autoPrint={settings.printnode_auto_print}
        maxRetries={settings.printnode_max_retries ?? 2}
        printerWidth={settings.printer_width || '80mm'}
        logoUrl={settings.logo_url}
        storeName={settings.name}
        storeAddress={settings.address}
        storePhone={settings.phone}
        storeWhatsapp={settings.whatsapp}
        printFooterMessage={settings.print_footer_message}
        onPrinterChange={(id) => setSettings({ ...settings, printnode_printer_id: id })}
        onAutoPrintChange={(v) => setSettings({ ...settings, printnode_auto_print: v })}
        onMaxRetriesChange={(v) => setSettings({ ...settings, printnode_max_retries: v })}
        onPrinterWidthChange={(v) => setSettings({ ...settings, printer_width: v })}
        onPrintFooterMessageChange={(v) => setSettings({ ...settings, print_footer_message: v })}
      />
      <PrintJobHistory storeId={settings.id} printerId={settings.printnode_printer_id} />
    </div>
  );
}
