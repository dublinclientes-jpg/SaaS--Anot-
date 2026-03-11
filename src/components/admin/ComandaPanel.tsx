import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Printer, RefreshCw, Usb, Unplug, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import {
  ComandaData,
  generateESCPOSComanda,
  saveLastComanda,
  getLastComanda,
  getPrinter,
} from '@/shared/lib/thermalPrinter';
import { formatPhone, formatCurrency } from '@/shared/lib/formatters';

interface ComandaPanelProps {
  order?: ComandaData | null;
  onClose?: () => void;
}

const paymentLabels: Record<string, string> = {
  pix: 'PIX',
  cartao_credito: 'CARTÃO CRÉDITO',
  cartao_debito: 'CARTÃO DÉBITO',
  dinheiro: 'DINHEIRO',
};

export default function ComandaPanel({ order: externalOrder }: ComandaPanelProps) {
  const [order, setOrder] = useState<ComandaData | null>(externalOrder || null);
  const [isPrinterConnected, setIsPrinterConnected] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (!externalOrder) {
      getLastComanda().then((lastOrder) => {
        if (lastOrder) setOrder(lastOrder);
      });
    }
  }, [externalOrder]);

  useEffect(() => {
    if (externalOrder) {
      setOrder(externalOrder);
      saveLastComanda(externalOrder);
    }
  }, [externalOrder]);

  const handleConnectPrinter = async () => {
    const printer = getPrinter();
    if (printer.isConnected()) {
      await printer.disconnect();
      setIsPrinterConnected(false);
      toast.info('Impressora desconectada');
    } else {
      const connected = await printer.connect();
      setIsPrinterConnected(connected);
      toast[connected ? 'success' : 'error'](connected ? 'Impressora conectada' : 'Falha ao conectar impressora');
    }
  };

  const handlePrint = async () => {
    if (!order) { toast.error('Nenhuma comanda para imprimir'); return; }
    const printer = getPrinter();
    if (!printer.isConnected()) { toast.error('Conecte a impressora primeiro'); return; }
    setIsPrinting(true);
    try {
      const escposData = generateESCPOSComanda(order);
      const success = await printer.print(escposData);
      toast[success ? 'success' : 'error'](success ? 'Comanda impressa' : 'Falha ao imprimir');
    } catch (error) {
      console.error('Print error:', error);
      toast.error('Erro ao imprimir');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleReprint = async () => {
    const lastOrder = await getLastComanda();
    if (lastOrder) { setOrder(lastOrder); toast.info('Última comanda carregada'); }
    else toast.error('Nenhuma comanda anterior');
  };

  const serviceConfig = {
    delivery: { label: 'ENTREGAR', className: 'bg-destructive text-destructive-foreground' },
    pickup: { label: 'RETIRAR', className: 'bg-primary text-primary-foreground' },
    dine_in: { label: 'MESA', className: 'bg-primary text-primary-foreground' },
  };
  const service = serviceConfig[order?.tipo_servico as keyof typeof serviceConfig] || serviceConfig.delivery;

  return (
    <div className="flex flex-col h-full">
      {/* Controls */}
      <div className="flex gap-2 p-3 border-b border-border">
        <Button
          size="sm"
          variant={isPrinterConnected ? 'default' : 'outline'}
          onClick={handleConnectPrinter}
        >
          {isPrinterConnected ? <><Usb className="w-4 h-4 mr-1" />Conectada</> : <><Unplug className="w-4 h-4 mr-1" />Conectar</>}
        </Button>
        <Button size="sm" onClick={handlePrint} disabled={!order || isPrinting}>
          {isPrinting ? <RefreshCw className="w-4 h-4 mr-1 animate-spin" /> : <Printer className="w-4 h-4 mr-1" />}
          Imprimir
        </Button>
        <Button size="sm" variant="outline" onClick={handleReprint}>
          <RotateCcw className="w-4 h-4 mr-1" />
          Reimprimir última
        </Button>
      </div>

      {/* Comanda Preview */}
      <div className="flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-[280px] bg-card border border-border rounded-xl p-4 shadow-lg font-mono text-xs">
          {order ? (
            <>
              {/* Header */}
              <div className="text-center mb-4">
                <p className="text-muted-foreground text-[10px] uppercase tracking-wider">Comanda</p>
                <p className="text-4xl font-bold text-foreground leading-tight">#{order.order_number}</p>
                <p className="text-muted-foreground">{order.hora}</p>
              </div>

              <div className="border-t border-dashed border-border my-3" />

              {/* Fields */}
              <div className="space-y-1.5">
                <Field label="CLIENTE" value={order.cliente} />
                <Field label="WHATSAPP" value={formatPhone(order.whatsapp)} />
                {order.endereco && <Field label="ENDEREÇO" value={order.endereco} />}
                {order.referencia && <Field label="REFERÊNCIA" value={order.referencia} />}
                <Field label="PAGAMENTO" value={paymentLabels[order.forma_pagamento] || order.forma_pagamento} />
                {order.troco && <Field label="TROCO" value={order.troco} />}
              </div>

              <div className="border-t border-dashed border-border my-3" />

              {/* Items */}
              <div className="space-y-1.5">
                {order.items.map((item, idx) => (
                  <div key={idx}>
                    <p className="text-foreground font-medium">{item.qty}x {item.nome}</p>
                    {item.observacao && (
                      <p className="text-muted-foreground pl-3 text-[10px]">– {item.observacao}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-border my-3" />

              {/* Footer */}
              <div className="space-y-1">
                {order.taxa_entrega > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">TAXA ENTREGA:</span>
                    <span className="text-foreground">{formatCurrency(order.taxa_entrega)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold">
                  <span className="text-foreground">TOTAL:</span>
                  <span className="text-primary">{formatCurrency(order.total)}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-border my-3" />

              {/* Service Type */}
              <div className={`text-center py-2 rounded-lg font-bold text-sm ${service.className}`}>
                {service.label}
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Aguardando pedido...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-muted-foreground">{label}: </span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}
