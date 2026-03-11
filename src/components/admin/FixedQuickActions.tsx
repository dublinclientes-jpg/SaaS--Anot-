import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Users, Printer, Loader2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { PrintNodeSettings } from "./PrintNodeSettings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PrinterWidth } from "@/shared/lib/thermalPrinter";

interface Store {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  printnode_printer_id?: string | null;
  printnode_auto_print?: boolean | null;
  printnode_max_retries?: number | null;
  printer_width?: string | null;
  address?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  print_footer_message?: string | null;
}

interface FixedQuickActionsProps {
  store: Store | null;
  onStoreUpdate: (updates: Partial<Store>) => void;
}

export function FixedQuickActions({ store, onStoreUpdate }: FixedQuickActionsProps) {
  const navigate = useNavigate();
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!store) return null;

  const handlePrinterChange = async (printerId: string | null) => {
    setSaving(true);
    const { error } = await supabase
      .from("stores")
      .update({ printnode_printer_id: printerId })
      .eq("id", store.id);

    if (!error) {
      onStoreUpdate({ printnode_printer_id: printerId });
      toast.success("Impressora atualizada!");
    } else {
      toast.error("Erro ao salvar impressora");
    }
    setSaving(false);
  };

  const handleAutoPrintChange = async (enabled: boolean) => {
    setSaving(true);
    const { error } = await supabase
      .from("stores")
      .update({ printnode_auto_print: enabled })
      .eq("id", store.id);

    if (!error) {
      onStoreUpdate({ printnode_auto_print: enabled });
      toast.success(enabled ? "Impressão automática ativada!" : "Impressão automática desativada!");
    } else {
      toast.error("Erro ao salvar configuração");
    }
    setSaving(false);
  };

  const handleMaxRetriesChange = async (maxRetries: number) => {
    setSaving(true);
    const { error } = await supabase
      .from("stores")
      .update({ printnode_max_retries: maxRetries })
      .eq("id", store.id);

    if (!error) {
      onStoreUpdate({ printnode_max_retries: maxRetries });
    } else {
      toast.error("Erro ao salvar configuração");
    }
    setSaving(false);
  };

  const handlePrinterWidthChange = async (width: PrinterWidth) => {
    setSaving(true);
    const { error } = await supabase
      .from("stores")
      .update({ printer_width: width })
      .eq("id", store.id);

    if (!error) {
      onStoreUpdate({ printer_width: width });
      toast.success("Tipo de impressora atualizado!");
    } else {
      toast.error("Erro ao salvar configuração");
    }
    setSaving(false);
  };

  const handlePrintFooterMessageChange = async (message: string) => {
    const { error } = await supabase
      .from("stores")
      .update({ print_footer_message: message })
      .eq("id", store.id);

    if (!error) {
      onStoreUpdate({ print_footer_message: message });
    }
  };

  return (
    <>
      {/* Fixed Quick Actions Bar */}
      <div className="fixed top-3 right-3 md:top-4 md:right-5 z-40 flex items-center gap-2 bg-card/95 backdrop-blur-sm border border-border rounded-2xl p-2 shadow-lg">
        {/* WhatsApp / Integrações - Green background */}
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <button
              onClick={() => navigate("/dashboard/integrations")}
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 bg-[#25D366] text-white hover:bg-[#1fb855] shadow-sm"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs font-medium">
            WhatsApp & Integrações
          </TooltipContent>
        </Tooltip>

        {/* App do Garçom / Staff Management - Purple background */}
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <button
              onClick={() => navigate("/dashboard/staff")}
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 bg-[#8B5CF6] text-white hover:bg-[#7c3aed] shadow-sm"
            >
              <Users className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs font-medium">
            App do Garçom
          </TooltipContent>
        </Tooltip>

        {/* Impressão - Gray background */}
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className={cn(
                "flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 shadow-sm",
                "bg-muted text-foreground hover:bg-muted/80",
                store.printnode_auto_print && "ring-2 ring-primary/50"
              )}
            >
              <Printer className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs font-medium">
            Configurar Impressão
            {store.printnode_auto_print && (
              <span className="ml-1 text-primary">(Auto: ON)</span>
            )}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Print Settings Modal */}
      <Dialog open={isPrintModalOpen} onOpenChange={setIsPrintModalOpen}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Printer className="w-4 h-4" />
              Configuração de Impressão
              {saving && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
            </DialogTitle>
          </DialogHeader>
          
          <PrintNodeSettings
            storeId={store.id}
            printerId={store.printnode_printer_id || null}
            autoPrint={store.printnode_auto_print ?? false}
            maxRetries={store.printnode_max_retries ?? 3}
            printerWidth={(store.printer_width as PrinterWidth) || "80mm"}
            logoUrl={store.logo_url}
            storeName={store.name}
            storeAddress={store.address}
            storePhone={store.phone}
            storeWhatsapp={store.whatsapp}
            printFooterMessage={store.print_footer_message}
            onPrinterChange={handlePrinterChange}
            onAutoPrintChange={handleAutoPrintChange}
            onMaxRetriesChange={handleMaxRetriesChange}
            onPrinterWidthChange={handlePrinterWidthChange}
            onPrintFooterMessageChange={handlePrintFooterMessageChange}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
