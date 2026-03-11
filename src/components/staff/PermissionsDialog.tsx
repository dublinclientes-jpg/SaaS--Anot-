import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import type { StaffPermissions } from "./types";

type PermissionKeys = Omit<StaffPermissions, "id">;

const PERMISSION_ITEMS: Array<{ key: keyof PermissionKeys; label: string; description: string }> = [
  { key: "can_open_cashier", label: "Abrir caixa", description: "Pode iniciar o expediente" },
  { key: "can_close_cashier", label: "Fechar caixa", description: "Pode encerrar o expediente" },
  { key: "can_cancel_orders", label: "Cancelar pedidos", description: "Pode cancelar pedidos" },
  { key: "can_apply_discounts", label: "Aplicar descontos", description: "Pode aplicar descontos em vendas" },
  { key: "can_view_reports", label: "Visualizar relatórios", description: "Acesso aos relatórios do sistema" },
  { key: "can_finalize_sales", label: "Finalizar vendas", description: "Pode receber pagamentos" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffName: string;
  permissions: PermissionKeys;
  onPermissionChange: (key: keyof PermissionKeys, value: boolean) => void;
  onSave: () => void;
  isPending: boolean;
}

export function PermissionsDialog({
  open, onOpenChange, staffName, permissions,
  onPermissionChange, onSave, isPending
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Permissões do Caixa</DialogTitle>
          <DialogDescription>Configure as permissões de {staffName}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {PERMISSION_ITEMS.map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <Label>{label}</Label>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
              <Switch
                checked={permissions[key]}
                onCheckedChange={(checked) => onPermissionChange(key, checked)}
              />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={onSave} disabled={isPending}>
            {isPending ? "Salvando..." : "Salvar permissões"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
