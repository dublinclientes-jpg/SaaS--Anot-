import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MaskedInput } from "@/components/ui/masked-input";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";
import { validateStrongPassword } from "@/shared/lib/validators";

interface FormData {
  name: string;
  cpf: string;
  role: "admin" | "garcom";
  password: string;
}

const formatCPF = (cpf: string) => {
  const cleaned = cpf.replace(/\D/g, "");
  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  formData: FormData;
  onFormChange: (data: Partial<FormData>) => void;
  onSubmit: () => void;
  isPending: boolean;
}

export function StaffFormDialog({ open, onOpenChange, mode, formData, onFormChange, onSubmit, isPending }: Props) {
  const isCreate = mode === "create";
  const passwordValid = !formData.password || validateStrongPassword(formData.password).isValid;
  const canSubmit = isCreate
    ? !!(formData.name && formData.cpf && validateStrongPassword(formData.password).isValid && !isPending)
    : !isPending && (formData.password.length === 0 || validateStrongPassword(formData.password).isValid);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isCreate ? "Novo Garçom" : "Editar Usuário"}</DialogTitle>
          <DialogDescription>
            {isCreate ? "Adicione um novo garçom ao App do Garçom" : "Altere as informações do funcionário"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Nome completo</Label>
            <Input
              value={formData.name}
              onChange={(e) => onFormChange({ name: e.target.value })}
              placeholder="Nome do garçom"
            />
          </div>
          <div className="space-y-2">
            <Label>CPF {!isCreate && "(login)"}</Label>
            {isCreate ? (
              <MaskedInput
                maskType="cpf"
                value={formData.cpf}
                onValueChange={(rawValue) => onFormChange({ cpf: rawValue })}
                placeholder="000.000.000-00"
              />
            ) : (
              <Input value={formatCPF(formData.cpf)} disabled className="bg-muted" />
            )}
          </div>
          <div className="space-y-2">
            <Label>Cargo</Label>
            <Select value={formData.role} onValueChange={(value: "admin" | "garcom") => onFormChange({ role: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="garcom">Garçom</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{isCreate ? "Senha de acesso" : "Nova senha (deixe vazio para manter)"}</Label>
            <Input
              type="text"
              value={formData.password}
              onChange={(e) => onFormChange({ password: e.target.value })}
              placeholder={isCreate ? "Senha forte" : "Digite para redefinir a senha"}
            />
            {formData.password && <PasswordStrengthIndicator password={formData.password} />}
            <p className="text-xs text-muted-foreground">
              {isCreate
                ? "O garçom usará esta senha para fazer login no App do Garçom"
                : "Deixe em branco para manter a senha atual."}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={onSubmit} disabled={!canSubmit}>
            {isPending ? (isCreate ? "Criando..." : "Salvando...") : (isCreate ? "Criar garçom" : "Salvar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
