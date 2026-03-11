/**
 * BroadcastModal — Inline broadcast wizard (no nested dialogs).
 * Steps render inside the parent modal via content swap.
 */
import { useState, useEffect } from "react";
import {
  Send, Loader2, Megaphone, Search, Check, ChevronLeft, ChevronRight,
  CheckCircle2, XCircle, Clock, AlertCircle, WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatPhone } from "@/shared/lib/formatters";

interface Props { storeId: string }

interface Customer {
  id: string;
  name: string;
  phone: string;
  total_orders: number;
  total_spent: number;
}

interface SendError {
  type: "whatsapp_disconnected" | "network" | "timeout" | "unknown";
  message: string;
  details?: string;
}

const templates = [
  { id: "promo", label: "Promoção", emoji: "🎉", message: "Olá {nome}! 🍕\n\nTemos uma promoção especial para você! Confira nosso cardápio e aproveite os descontos exclusivos.\n\nAguardamos seu pedido! 🚀" },
  { id: "comeback", label: "Retorno", emoji: "🔄", message: "Olá {nome}! 👋\n\nSentimos sua falta! Faz um tempo que você não nos visita.\n\nQue tal matar a saudade com um pedido especial? 😋" },
  { id: "thanks", label: "Agradecimento", emoji: "💛", message: "Olá {nome}! 😊\n\nGostaríamos de agradecer pela sua preferência!\n\nSua satisfação é muito importante para nós. 🙏" },
  { id: "loyalty", label: "Fidelidade", emoji: "🎁", message: "Olá {nome}! 🎉\n\nVocê é um cliente especial! Aproveite seus pontos de fidelidade no próximo pedido. 🏆" },
  { id: "custom", label: "Personalizado", emoji: "✏️", message: "Olá {nome}!\n\n" },
];

export function BroadcastModal({ storeId }: Props) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Wizard state
  const [wizardActive, setWizardActive] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState("");
  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sendStats, setSendStats] = useState({ sent: 0, failed: 0, total: 0 });
  const [sendError, setSendError] = useState<SendError | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from("customers")
          .select("id, name, phone, total_orders, total_spent")
          .eq("store_id", storeId)
          .order("last_order_at", { ascending: false });
        setCustomers(data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [storeId]);

  const resetWizard = () => {
    setWizardActive(false);
    setStep(1);
    setSelectedTemplate(null);
    setMessageContent("");
    setSelectedCustomers(new Set());
    setSearchQuery("");
    setSending(false);
    setSendProgress(0);
    setSendStats({ sent: 0, failed: 0, total: 0 });
    setSendError(null);
  };

  const startWizard = () => {
    setWizardActive(true);
    setStep(1);
    setSelectedCustomers(new Set(customers.map(c => c.id)));
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.phone.includes(searchQuery)
  );

  const toggleCustomer = (id: string) => {
    const s = new Set(selectedCustomers);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelectedCustomers(s);
  };

  const parseError = (error: any): SendError => {
    const msg = error?.message || error?.error || String(error);
    if (msg.includes("WhatsApp não está conectado") || msg.includes("WhatsApp desconectado"))
      return { type: "whatsapp_disconnected", message: "WhatsApp desconectado", details: "Conecte seu WhatsApp antes de fazer disparos." };
    if (msg.includes("WhatsApp não configurado"))
      return { type: "whatsapp_disconnected", message: "WhatsApp não configurado", details: "Configure e conecte seu WhatsApp antes de fazer disparos." };
    if (msg.includes("network") || msg.includes("fetch"))
      return { type: "network", message: "Erro de conexão", details: "Verifique sua internet e tente novamente." };
    if (msg.includes("timeout"))
      return { type: "timeout", message: "Tempo limite excedido", details: "Algumas mensagens podem não ter sido enviadas." };
    return { type: "unknown", message: "Erro ao enviar", details: msg };
  };

  const startBroadcast = async () => {
    if (selectedCustomers.size === 0 || sending) return;
    setSending(true);
    setSendError(null);
    setStep(3);
    const list = customers.filter(c => selectedCustomers.has(c.id));
    setSendStats({ sent: 0, failed: 0, total: list.length });
    setSendProgress(0);

    try {
      const { data: campaign, error: cErr } = await supabase
        .from("whatsapp_campaigns")
        .insert({
          store_id: storeId,
          name: `Disparo ${new Date().toLocaleDateString("pt-BR")}`,
          message_content: messageContent,
          filters: {},
          status: "sending",
          total_recipients: list.length,
          started_at: new Date().toISOString(),
          scheduled_at: null,
          is_recurring: false,
          recurring_days: null,
        })
        .select().single();
      if (cErr) throw cErr;

      await supabase.from("whatsapp_campaign_recipients").insert(
        list.map(c => ({ campaign_id: campaign.id, customer_id: c.id, customer_phone: c.phone, customer_name: c.name, status: "pending" }))
      );

      let done = false, polls = 0;
      const maxPolls = 300;
      const interval = setInterval(async () => {
        if (done) return;
        polls++;
        const { data: stats } = await supabase.from("whatsapp_campaign_recipients").select("status, error_message").eq("campaign_id", campaign.id);
        if (!stats) return;
        const sent = stats.filter(r => r.status === "sent").length;
        const failed = stats.filter(r => r.status === "failed").length;
        const processed = sent + failed;
        setSendProgress(stats.length > 0 ? (processed / stats.length) * 100 : 0);
        setSendStats({ sent, failed, total: stats.length });

        if ((processed >= stats.length && stats.length > 0) || polls >= maxPolls) {
          done = true;
          clearInterval(interval);
          await supabase.from("whatsapp_campaigns").update({
            status: failed === stats.length ? "failed" : processed < stats.length ? "timeout" : "completed",
            sent_count: sent, failed_count: failed, completed_at: new Date().toISOString(),
          }).eq("id", campaign.id);
          if (failed === stats.length) setSendError(parseError({ message: stats[0]?.error_message || "Todas falharam" }));
          setSending(false);
          setStep(4);
        }
      }, 500);

      const { error: invokeErr } = await supabase.functions.invoke("whatsapp_broadcast", { body: { campaign_id: campaign.id } });
      if (invokeErr) {
        done = true;
        clearInterval(interval);
        setSendError(parseError(invokeErr));
        setSending(false);
        setStep(4);
      }
    } catch (e: any) {
      console.error(e);
      setSendError(parseError(e));
      setSending(false);
      setStep(4);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>;
  }

  // ── Landing view ──
  if (!wizardActive) {
    return (
      <div className="flex flex-col items-center text-center py-10 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
          <Megaphone className="w-6 h-6 text-blue-600" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">{customers.length} clientes na base</p>
          <p className="text-xs text-muted-foreground">Envie promoções e campanhas via WhatsApp</p>
        </div>
        <Button onClick={startWizard} size="sm" className="gap-2">
          <Send className="w-3.5 h-3.5" /> Criar Disparo
        </Button>
      </div>
    );
  }

  // ── Step indicator ──
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-2 pb-3 border-b border-border/40 mb-4">
      {[1, 2].map(s => (
        <div key={s} className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-medium ${
            s === step ? "bg-primary text-primary-foreground" : s < step ? "bg-green-500 text-white" : "bg-muted text-muted-foreground"
          }`}>
            {s < step ? <Check className="w-3 h-3" /> : s}
          </div>
          {s < 2 && <div className={`w-8 h-0.5 ${s < step ? "bg-green-500" : "bg-muted"}`} />}
        </div>
      ))}
    </div>
  );

  // ── Step 1: Message ──
  if (step === 1) {
    return (
      <div className="space-y-4">
        <StepIndicator />
        <div className="text-center space-y-0.5">
          <p className="text-sm font-semibold text-foreground">Escolha ou escreva sua mensagem</p>
          <p className="text-[11px] text-muted-foreground">Use {"{nome}"} para personalizar</p>
        </div>

        {/* Templates - compact grid */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {templates.map(t => (
            <button key={t.id} onClick={() => { setSelectedTemplate(t.id); setMessageContent(t.message); }}
              className={`p-2 rounded-lg border text-center transition-all ${
                selectedTemplate === t.id ? "border-primary bg-primary/5 shadow-sm" : "border-border/60 hover:border-primary/40"
              }`}>
              <span className="text-base">{t.emoji}</span>
              <p className="text-[10px] font-medium mt-0.5 text-foreground leading-tight">{t.label}</p>
            </button>
          ))}
        </div>

        {/* Message textarea - immediately after templates */}
        <Textarea
          value={messageContent}
          onChange={(e) => setMessageContent(e.target.value)}
          placeholder="Digite sua mensagem aqui..."
          className="min-h-[120px] text-sm"
        />
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>{messageContent.length} caracteres</span>
          {messageContent.length > 0 && messageContent.length < 10 && <span className="text-destructive">Mínimo 10 caracteres</span>}
        </div>

        {/* Preview */}
        {messageContent && (
          <div className="bg-muted/40 p-3 rounded-lg border border-border/30">
            <p className="text-[10px] font-medium text-muted-foreground mb-1">Pré-visualização:</p>
            <p className="text-xs whitespace-pre-wrap text-foreground leading-relaxed">{messageContent.replace(/{nome}/gi, "João")}</p>
          </div>
        )}

        <div className="flex justify-between pt-3 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={resetWizard} className="h-8 text-xs"><ChevronLeft className="w-3.5 h-3.5 mr-1" /> Voltar</Button>
          <Button size="sm" onClick={() => setStep(2)} disabled={messageContent.trim().length < 10} className="h-8 text-xs">Próximo <ChevronRight className="w-3.5 h-3.5 ml-1" /></Button>
        </div>
      </div>
    );
  }

  // ── Step 2: Recipients ──
  if (step === 2) {
    return (
      <div className="space-y-3">
        <StepIndicator />
        <div className="text-center space-y-0.5">
          <p className="text-sm font-semibold text-foreground">Selecione os destinatários</p>
          <p className="text-[11px] text-muted-foreground">{selectedCustomers.size} de {customers.length} selecionados</p>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Buscar..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8 h-8 text-xs" />
          </div>
          <Button variant="outline" size="sm" className="h-8 text-[11px]" onClick={() => setSelectedCustomers(new Set(filteredCustomers.map(c => c.id)))}>Todos</Button>
          <Button variant="outline" size="sm" className="h-8 text-[11px]" onClick={() => setSelectedCustomers(new Set())}>Limpar</Button>
        </div>
        <div className="border border-border/60 rounded-lg overflow-hidden">
          <ScrollArea className="h-[220px]">
            <div className="divide-y divide-border/30">
              {filteredCustomers.map(c => (
                <div key={c.id} onClick={() => toggleCustomer(c.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors ${
                    selectedCustomers.has(c.id) ? "bg-primary/5" : "hover:bg-muted/50"
                  }`}>
                  <Checkbox checked={selectedCustomers.has(c.id)} onCheckedChange={() => toggleCustomer(c.id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate text-foreground">{c.name}</p>
                    <p className="text-[10px] text-muted-foreground">{formatPhone(c.phone)}</p>
                  </div>
                  <div className="text-right text-[10px] text-muted-foreground shrink-0">
                    <p>{c.total_orders} ped.</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
        <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-lg flex items-start gap-2">
          <Send className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-[11px] text-amber-700">
            <span className="font-semibold">Envio imediato</span> — {selectedCustomers.size} clientes
          </p>
        </div>
        <div className="flex justify-between pt-3 border-t border-border/40">
          <Button variant="outline" size="sm" onClick={() => setStep(1)} className="h-8 text-xs"><ChevronLeft className="w-3.5 h-3.5 mr-1" /> Voltar</Button>
          <Button size="sm" onClick={startBroadcast} disabled={selectedCustomers.size === 0 || sending} className="gap-1.5 h-8 text-xs">
            <Send className="w-3.5 h-3.5" /> Enviar agora
          </Button>
        </div>
      </div>
    );
  }

  // ── Step 3: Progress ──
  if (step === 3) {
    return (
      <div className="space-y-4 py-6">
        <div className="text-center">
          <p className="text-sm font-semibold text-foreground">Enviando mensagens...</p>
        </div>
        <div className="space-y-2">
          <Progress value={sendProgress} className="h-2.5" />
          <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin text-primary" />
            {sendStats.sent + sendStats.failed} de {sendStats.total} processadas
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { icon: CheckCircle2, value: sendStats.sent, label: "Enviadas", color: "text-green-600", bg: "bg-green-500/10" },
            { icon: XCircle, value: sendStats.failed, label: "Falhas", color: "text-red-500", bg: "bg-red-500/10" },
            { icon: Clock, value: sendStats.total - sendStats.sent - sendStats.failed, label: "Pendentes", color: "text-muted-foreground", bg: "bg-muted" },
          ].map(s => (
            <div key={s.label} className={`text-center p-2.5 rounded-lg ${s.bg}`}>
              <s.icon className={`w-3.5 h-3.5 ${s.color} mx-auto mb-0.5`} />
              <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Step 4: Result ──
  const hasError = sendError || sendStats.failed === sendStats.total;
  const partial = sendStats.sent > 0 && sendStats.failed > 0;
  return (
    <div className="text-center py-6 space-y-4">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
        hasError && sendStats.sent === 0 ? "bg-red-500/10" : partial ? "bg-amber-500/10" : "bg-green-500/10"
      }`}>
        {hasError && sendStats.sent === 0
          ? sendError?.type === "whatsapp_disconnected" ? <WifiOff className="w-6 h-6 text-red-500" /> : <XCircle className="w-6 h-6 text-red-500" />
          : partial ? <AlertCircle className="w-6 h-6 text-amber-500" /> : <CheckCircle2 className="w-6 h-6 text-green-500" />}
      </div>
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-foreground">
          {hasError && sendStats.sent === 0 ? "Falha no Disparo" : partial ? "Disparo Parcial" : "Disparo Concluído!"}
        </p>
        <p className="text-xs text-muted-foreground">
          {hasError && sendStats.sent === 0 ? sendError?.message : partial ? "Algumas mensagens não foram enviadas" : "Campanha enviada com sucesso"}
        </p>
      </div>
      {sendError && (
        <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-lg text-left">
          <p className="text-xs font-medium text-red-700">{sendError.message}</p>
          {sendError.details && <p className="text-[10px] text-red-600 mt-0.5">{sendError.details}</p>}
        </div>
      )}
      {(sendStats.sent > 0 || sendStats.failed > 0) && (
        <div className="flex justify-center gap-6">
          {sendStats.sent > 0 && <div><p className="text-lg font-bold text-green-600">{sendStats.sent}</p><p className="text-[10px] text-muted-foreground">Enviadas</p></div>}
          {sendStats.failed > 0 && <div><p className="text-lg font-bold text-red-500">{sendStats.failed}</p><p className="text-[10px] text-muted-foreground">Falhas</p></div>}
        </div>
      )}
      <Button size="sm" onClick={resetWizard} className="h-8 text-xs">Fechar</Button>
    </div>
  );
}
