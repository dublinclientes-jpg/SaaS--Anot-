/**
 * AutoMessagesModal — Configure automatic WhatsApp messages by order status.
 * Compact layout for modal context.
 */
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Save, Loader2 } from "lucide-react";

interface Props { storeId: string }

interface AutoMessage {
  id?: string;
  restaurant_id: string;
  status_pedido: string;
  mensagem: string;
  ativo: boolean;
}

const ORDER_STATUSES = [
  { key: "preparando", label: "Preparando", description: "Pedido em preparo", emoji: "👨‍🍳" },
  { key: "pronto", label: "Pronto", description: "Pedido pronto", emoji: "✅" },
  { key: "entregando", label: "Saiu para Entrega", description: "Entregador saiu", emoji: "🚗" },
  { key: "entregue", label: "Entregue", description: "Pedido entregue", emoji: "🎉" },
];

export function AutoMessagesModal({ storeId }: Props) {
  const [messages, setMessages] = useState<Record<string, AutoMessage>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase
          .from("mensagens_automaticas_whatsapp")
          .select("*")
          .eq("restaurant_id", storeId);
        if (error) throw error;
        const map: Record<string, AutoMessage> = {};
        ORDER_STATUSES.forEach((s) => {
          map[s.key] = { restaurant_id: storeId, status_pedido: s.key, mensagem: "", ativo: false };
        });
        data?.forEach((msg) => {
          map[msg.status_pedido] = {
            id: msg.id, restaurant_id: msg.restaurant_id,
            status_pedido: msg.status_pedido, mensagem: msg.mensagem, ativo: msg.ativo,
          };
        });
        setMessages(map);
      } catch (e) {
        console.error(e);
        toast.error("Erro ao carregar mensagens");
      } finally { setLoading(false); }
    })();
  }, [storeId]);

  const update = (key: string, field: "mensagem" | "ativo", value: string | boolean) => {
    setMessages((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  };

  const save = async (key: string) => {
    const msg = messages[key];
    setSaving(key);
    try {
      if (msg.id) {
        const { error } = await supabase.from("mensagens_automaticas_whatsapp")
          .update({ mensagem: msg.mensagem, ativo: msg.ativo }).eq("id", msg.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("mensagens_automaticas_whatsapp")
          .insert({ restaurant_id: storeId, status_pedido: key, mensagem: msg.mensagem, ativo: msg.ativo })
          .select().single();
        if (error) throw error;
        setMessages((prev) => ({ ...prev, [key]: { ...prev[key], id: data.id } }));
      }
      toast.success("Mensagem salva!");
    } catch { toast.error("Erro ao salvar"); }
    finally { setSaving(null); }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-muted-foreground">
        Variáveis disponíveis: <code className="bg-muted px-1 rounded text-[10px]">{"{nome}"}</code> <code className="bg-muted px-1 rounded text-[10px]">{"{pedido}"}</code>
      </p>

      {ORDER_STATUSES.map((status) => {
        const msg = messages[status.key];
        return (
          <div key={status.key} className="rounded-lg border border-border/60 bg-card overflow-hidden">
            {/* Header row */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 bg-muted/30">
              <div className="flex items-center gap-2">
                <span className="text-sm">{status.emoji}</span>
                <div>
                  <p className="text-xs font-semibold text-foreground leading-tight">{status.label}</p>
                  <p className="text-[10px] text-muted-foreground leading-tight">{status.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground">{msg?.ativo ? "Ativo" : "Off"}</span>
                <Switch
                  id={`sw-${status.key}`}
                  checked={msg?.ativo ?? false}
                  onCheckedChange={(v) => update(status.key, "ativo", v)}
                />
              </div>
            </div>
            {/* Body */}
            <div className="px-3 py-2 space-y-1.5">
              <Textarea
                placeholder={`Ex: Olá! Seu pedido está ${status.label.toLowerCase()}. 🍕`}
                value={msg?.mensagem ?? ""}
                onChange={(e) => update(status.key, "mensagem", e.target.value)}
                rows={2}
                className="text-xs resize-none min-h-[52px]"
              />
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => save(status.key)} disabled={saving === status.key} className="gap-1 h-6 text-[11px] px-2">
                  {saving === status.key ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                  Salvar
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
