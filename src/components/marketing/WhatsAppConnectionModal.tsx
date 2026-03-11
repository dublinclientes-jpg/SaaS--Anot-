/**
 * WhatsAppConnectionModal — Clean connection UI for Marketing Hub.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import {
  MessageCircle, Loader2, CheckCircle2, XCircle, Unplug, Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { toast } from "sonner";

interface Props { storeId: string }

export function WhatsAppConnectionModal({ storeId }: Props) {
  const { profile } = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [whatsappStatus, setWhatsappStatus] = useState<string>("disconnected");
  const [instanceName, setInstanceName] = useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [whatsappName, setWhatsappName] = useState<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const pollStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke("conectarWhatsAppRestaurante", { body: { restaurantId: storeId } });
      if (error || !data?.success) return null;
      return data.data;
    } catch { return null; }
  }, [storeId]);

  useEffect(() => {
    const start = () => {
      if (pollingRef.current) return;
      pollingRef.current = setInterval(async () => {
        const data = await pollStatus();
        if (!data) return;
        if (data.qrcode) setQrCode(data.qrcode);
        if (data.whatsapp_number) setWhatsappNumber(data.whatsapp_number);
        if (data.whatsapp_name) setWhatsappName(data.whatsapp_name);
        if (data.whatsapp_status === "connected") {
          setWhatsappStatus("connected"); setQrCode(null); setIsConnecting(false);
          toast.success("WhatsApp conectado!"); stop();
        } else { setWhatsappStatus(data.whatsapp_status || "connecting"); }
      }, 3000);
    };
    const stop = () => { if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; } };
    if ((whatsappStatus === "connecting" || isConnecting) && !isDisconnecting) start(); else stop();
    return () => stop();
  }, [whatsappStatus, isConnecting, pollStatus, isDisconnecting]);

  useEffect(() => {
    (async () => {
      try {
        const { data: store } = await supabase.from("stores")
          .select("uazapi_instance_name, whatsapp_status, whatsapp_number, whatsapp_name")
          .eq("id", storeId).maybeSingle();
        if (store) {
          setInstanceName((store as any).uazapi_instance_name);
          setWhatsappStatus((store as any).whatsapp_status || "disconnected");
          setWhatsappNumber((store as any).whatsapp_number || null);
          setWhatsappName((store as any).whatsapp_name || null);
        }
      } catch (e) { console.error(e); }
      finally { setIsLoading(false); }
    })();
  }, [storeId]);

  const handleConnect = async () => {
    setIsConnecting(true); setWhatsappStatus("connecting"); setQrCode(null);
    try {
      const { data, error } = await supabase.functions.invoke("conectarWhatsAppRestaurante", { body: { restaurantId: storeId } });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || "Falha");
      setInstanceName(data.data?.instance_name || null);
      if (data.data?.whatsapp_number) setWhatsappNumber(data.data.whatsapp_number);
      if (data.data?.whatsapp_name) setWhatsappName(data.data.whatsapp_name);
      if (data.data?.whatsapp_status === "connected") {
        setWhatsappStatus("connected"); setIsConnecting(false); toast.success("WhatsApp conectado!"); return;
      }
      if (data.data?.qrcode) setQrCode(data.data.qrcode);
      setWhatsappStatus("connecting");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao conectar"); }
  };

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      const { data, error } = await supabase.functions.invoke("whatsapp_disconnect_instance", { body: { restaurantId: storeId } });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || "Falha");
      setWhatsappStatus("disconnected"); setWhatsappNumber(null); setWhatsappName(null); setQrCode(null);
      toast.success("WhatsApp desconectado!");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao desconectar"); }
    finally { setIsDisconnecting(false); }
  };

  const fmt = (n: string) => {
    if (!n || n.length < 12) return n;
    return `+${n.slice(0,2)} (${n.slice(2,4)}) ${n.slice(4,9)}-${n.slice(9)}`;
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  // ── Connected ──
  if (whatsappStatus === "connected") {
    return (
      <div className="flex flex-col items-center text-center py-6 space-y-5">
        <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center">
          <MessageCircle className="w-7 h-7 text-white" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-950/50 text-green-700 dark:text-green-400 rounded-full text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" /> Conectado
        </div>
        <div className="space-y-0.5">
          {whatsappName && <p className="text-sm font-semibold text-foreground">{whatsappName}</p>}
          {whatsappNumber && <p className="text-xs text-muted-foreground">{fmt(whatsappNumber)}</p>}
        </div>
        <div className="flex flex-col gap-2 w-full max-w-[240px]">
          {profile?.is_owner && (
            <Button variant="outline" size="sm" className="gap-1.5 w-full" disabled={isSendingTest}
              onClick={async () => {
                setIsSendingTest(true);
                try {
                  const { data, error } = await supabase.functions.invoke("testarEnvioWhatsAppAnotoAgora");
                  if (error) { toast.error(error.message); return; }
                  if (data?.success) toast.success("Mensagem de teste enviada!");
                  else toast.error(data?.error || "Falha");
                } catch { toast.error("Erro desconhecido"); }
                finally { setIsSendingTest(false); }
              }}>
              {isSendingTest ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Enviar mensagem de teste
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="gap-1.5 w-full" disabled={isDisconnecting}>
                {isDisconnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unplug className="w-3.5 h-3.5" />}
                {isDisconnecting ? "Desconectando..." : "Desconectar"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Desconectar WhatsApp?</AlertDialogTitle>
                <AlertDialogDescription>Você poderá reconectar a qualquer momento.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDisconnect} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Desconectar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    );
  }

  // ── Connecting ──
  if (whatsappStatus === "connecting" || isConnecting) {
    return (
      <div className="flex flex-col items-center text-center py-6 space-y-5">
        {qrCode ? (
          <div className="p-3 bg-white rounded-xl shadow-sm border border-border/60">
            <img src={qrCode} alt="QR Code" className="w-56 h-56 object-contain" />
          </div>
        ) : (
          <div className="w-56 h-56 flex flex-col items-center justify-center bg-muted/30 rounded-xl border-2 border-dashed border-border/60 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Aguardando QR Code...</span>
          </div>
        )}
        <div className="space-y-1">
          <p className="text-sm font-semibold text-green-600">
            {qrCode ? "Escaneie o QR Code" : "Preparando conexão..."}
          </p>
          <p className="text-xs text-muted-foreground max-w-[280px]">
            {qrCode ? "WhatsApp → Menu → Dispositivos conectados → Conectar" : "O QR Code aparecerá em instantes"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-amber-600 text-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          {qrCode ? "Aguardando leitura..." : "Conectando..."}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleConnect} className="gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" /> {qrCode ? "Atualizar QR" : "Tentar novamente"}
          </Button>
          <Button variant="ghost" size="sm" className="text-destructive gap-1.5"
            onClick={() => { setWhatsappStatus("disconnected"); setQrCode(null); setIsConnecting(false); }}>
            <XCircle className="w-3.5 h-3.5" /> Cancelar
          </Button>
        </div>
      </div>
    );
  }

  // ── Disconnected ──
  return (
    <div className="flex flex-col items-center text-center py-8 space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-green-500/10 flex items-center justify-center">
        <MessageCircle className="w-7 h-7 text-green-500" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">Integração WhatsApp</p>
        <p className="text-xs text-muted-foreground">Conecte seu WhatsApp para enviar mensagens automáticas</p>
      </div>
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <XCircle className="w-3.5 h-3.5" /> Desconectado
      </div>
      <Button className="gap-2 bg-green-600 hover:bg-green-700 text-white" size="sm" onClick={handleConnect} disabled={isConnecting}>
        {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
        {isConnecting ? "Conectando..." : instanceName ? "Gerar novo QR Code" : "Conectar WhatsApp"}
      </Button>
    </div>
  );
}
