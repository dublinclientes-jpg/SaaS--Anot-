import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MaskedInput } from "@/components/ui/masked-input";
import { toast } from "sonner";
import { User, Lock, Eye, EyeOff, Save, Loader2 } from "lucide-react";

const STATES = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

export default function SettingsProfilePage() {
  const { profile } = useAuth();
  const [profileData, setProfileData] = useState({ full_name: "", phone: "", cep: "", city: "", state: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      const userData = profile as any;
      setProfileData({ full_name: userData.full_name || "", phone: userData.phone || "", cep: userData.cep || "", city: userData.city || "", state: userData.state || "" });
    }
  }, [profile]);

  const fetchAddressFromCep = useCallback(async (cepValue: string) => {
    const cleanCep = cepValue.replace(/\D/g, "");
    if (cleanCep.length !== 8) return;
    setCepLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      if (data.erro) { toast.error("CEP não encontrado"); return; }
      setProfileData(prev => ({ ...prev, city: data.localidade || "", state: data.uf || "" }));
      toast.success("Cidade e estado atualizados!");
    } catch { toast.error("Erro ao buscar CEP"); } finally { setCepLoading(false); }
  }, []);

  const formatCep = (value: string) => { const digits = value.replace(/\D/g, ""); return digits.length <= 5 ? digits : `${digits.slice(0, 5)}-${digits.slice(5, 8)}`; };
  const handleCepChange = (value: string) => { const formatted = formatCep(value); setProfileData(prev => ({ ...prev, cep: formatted })); if (formatted.replace(/\D/g, "").length === 8) fetchAddressFromCep(formatted); };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase.from("profiles").update({ full_name: profileData.full_name, phone: profileData.phone.replace(/\D/g, ""), cep: profileData.cep.replace(/\D/g, ""), city: profileData.city, state: profileData.state }).eq("id", profile.id);
      if (error) throw error;
      toast.success("Perfil atualizado com sucesso!");
    } catch { toast.error("Erro ao salvar perfil"); } finally { setSavingProfile(false); }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast.error("A senha deve ter no mínimo 6 caracteres"); return; }
    if (newPassword !== confirmPassword) { toast.error("As senhas não coincidem"); return; }
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Senha alterada!"); setNewPassword(""); setConfirmPassword("");
    } catch (e: any) { toast.error(e.message || "Erro"); } finally { setChangingPassword(false); }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3 px-4 pt-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><User className="w-4 h-4 text-primary" />Informações da Conta</CardTitle>
          <CardDescription className="text-xs">Atualize suas informações pessoais</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Email</Label>
            <Input value={profile?.email || ""} disabled className="h-8 text-xs bg-muted/50 border-dashed" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Nome Completo</Label>
              <Input value={profileData.full_name} onChange={(e) => setProfileData(p => ({ ...p, full_name: e.target.value }))} className="h-8 text-xs" placeholder="Seu nome completo" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Telefone/Celular</Label>
              <MaskedInput maskType="phone" value={profileData.phone} onValueChange={(v) => setProfileData(p => ({ ...p, phone: v }))} className="h-8 text-xs" placeholder="(00) 00000-0000" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">CEP</Label>
              <div className="relative">
                <Input value={profileData.cep} onChange={(e) => handleCepChange(e.target.value)} className="h-8 text-xs" placeholder="00000-000" maxLength={9} />
                {cepLoading && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-muted-foreground" />}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Cidade</Label>
              <Input value={profileData.city} onChange={(e) => setProfileData(p => ({ ...p, city: e.target.value }))} className="h-8 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Estado</Label>
              <Select value={profileData.state} onValueChange={(v) => setProfileData(p => ({ ...p, state: v }))}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="UF" /></SelectTrigger>
                <SelectContent>{STATES.map(uf => <SelectItem key={uf} value={uf} className="text-xs">{uf}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" disabled={savingProfile} onClick={handleSaveProfile}>
            {savingProfile ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Salvando...</> : <><Save className="w-3.5 h-3.5" />Salvar Informações</>}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 px-4 pt-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Lock className="w-4 h-4 text-primary" />Alterar Senha</CardTitle>
          <CardDescription className="text-xs">Atualize sua senha de acesso</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Nova Senha</Label>
              <div className="relative">
                <Input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-8 text-xs pr-8" placeholder="Mínimo 6 caracteres" />
                <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-8 w-8" onClick={() => setShowNewPassword(!showNewPassword)}>
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Confirmar Senha</Label>
              <div className="relative">
                <Input type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-8 text-xs pr-8" placeholder="Repita a nova senha" />
                <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-8 w-8" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" disabled={changingPassword || !newPassword || !confirmPassword} onClick={handleChangePassword}>
            {changingPassword ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Alterando...</> : <><Lock className="w-3.5 h-3.5" />Alterar Senha</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
