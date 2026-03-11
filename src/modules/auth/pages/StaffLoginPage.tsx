import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, User, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MaskedInput } from "@/components/ui/masked-input";
import logoFull from "@/assets/anoto-logo-full.png";
import { getDefaultRouteForRole, setStaffSession, type StaffRole } from "@/modules/auth/hooks/useStaffAuth";

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form fields
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");

  

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get value directly from input in case of autofill not triggering state update
    const cpfInput = document.getElementById('cpf') as HTMLInputElement;
    const inputValue = cpfInput?.value || '';
    const stateValue = cpf || '';
    
    // Use whichever has content, prefer input value for autofill cases
    const actualCpf = inputValue || stateValue;
    const actualCleanCpf = actualCpf.replace(/\D/g, "");
    
    // CPF validation
    
    if (!actualCleanCpf || actualCleanCpf.length !== 11) {
      toast.error("CPF inválido");
      
      return;
    }

    if (!password) {
      toast.error("Digite sua senha");
      return;
    }

    setIsLoading(true);

    try {
      // Use server-side authentication via edge function with action parameter
      const SUPABASE_URL = "https://wxiyjvtqgvbvcscbxxnq.supabase.co";
      const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4aXlqdnRxZ3ZidmNzY2J4eG5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxOTcxNjAsImV4cCI6MjA4MTc3MzE2MH0.03PrYEvv8xUUM-UVge_S4Kapo6RUBYkk5W0XPcxRg68";
      
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/staff-auth?action=login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ cpf: actualCleanCpf, password }),
        }
      );
      
      const data = await response.json();
      const error = !response.ok ? new Error(data?.error || 'Erro na requisição') : null;

      

      if (error) {
        
        toast.error("Erro ao fazer login");
        setIsLoading(false);
        return;
      }

      if (data?.error) {
        toast.error(data.error);
        setIsLoading(false);
        return;
      }

      if (!data?.success || !data?.staff) {
        toast.error("Erro inesperado ao fazer login");
        setIsLoading(false);
        return;
      }

      const staff = data.staff;

      // Store staff session using shared state
      setStaffSession({
        staffId: staff.id,
        storeId: staff.store_id,
        name: staff.name,
        cpf: actualCleanCpf,
        role: staff.role
      });

      toast.success(`Bem-vindo, ${staff.name}!`);
      const defaultRoute = getDefaultRouteForRole(staff.role as StaffRole);
      navigate(defaultRoute);
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Erro ao fazer login");
    } finally {
      setIsLoading(false);
    }
  };

  // Audit logging is now handled server-side in the edge function

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-4">
            <img src={logoFull} alt="Anoto" className="h-12" />
          </div>
          <CardTitle className="text-2xl font-bold">App do Garçom</CardTitle>
          <CardDescription>
            Entre com seu CPF e senha
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cpf">CPF</Label>
              <MaskedInput
                id="cpf"
                maskType="cpf"
                value={cpf}
                onValueChange={(raw) => setCpf(raw)}
                placeholder="000.000.000-00"
                leftIcon={<User className="w-4 h-4" />}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Entrar
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Button
              variant="link"
              onClick={() => navigate("/")}
              className="text-sm text-muted-foreground"
            >
              Voltar ao início
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
