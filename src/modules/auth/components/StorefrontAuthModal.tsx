import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User, LogOut, Phone, ArrowLeft, ShieldCheck, ShoppingBag, Star, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { useCustomerSession, useIsCustomerLoggedIn } from "@/modules/auth/hooks/useCustomerSession";
import { useModalBackHandler } from "@/shared/hooks/useModalBackHandler";

const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, "").slice(0, 11);
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
};

interface StorefrontAuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
}

type ModalView = "login" | "register" | "profile";

export default function StorefrontAuthModal({ open, onOpenChange, storeId }: StorefrontAuthModalProps) {
  const isMobile = useIsMobile();
  const { customerName, customerPhone, login, logout } = useCustomerSession();
  const isLoggedIn = useIsCustomerLoggedIn();

  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  useModalBackHandler(open, handleClose);

  const [view, setView] = useState<ModalView>("login");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [customerStats, setCustomerStats] = useState<{ total_orders: number; total_spent: number } | null>(null);

  useEffect(() => {
    if (open) {
      if (isLoggedIn) {
        setView("profile");
        fetchCustomerStats();
      } else {
        setView("login");
        setPhone("");
        setName("");
      }
    }
  }, [open, isLoggedIn]);

  const fetchCustomerStats = async () => {
    if (!customerPhone) return;
    try {
      const { data } = await supabase
        .from("customers")
        .select("total_orders, total_spent")
        .eq("store_id", storeId)
        .eq("phone", customerPhone.replace(/\D/g, ""))
        .maybeSingle();
      if (data) setCustomerStats(data);
    } catch { /* silent */ }
  };

  const cleanPhone = phone.replace(/\D/g, "");

  const handleLogin = async () => {
    if (cleanPhone.length < 10) {
      toast.error("Digite um telefone válido com DDD");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("customers")
        .select("name, phone")
        .eq("store_id", storeId)
        .eq("phone", cleanPhone)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        login(data.name, cleanPhone);
        toast.success(`Bem-vindo de volta, ${data.name.split(" ")[0]}! 👋`);
        onOpenChange(false);
      } else {
        setMode("register");
      }
    } catch (err) {
      console.error(err);
      toast.error("Erro ao buscar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const setMode = (m: ModalView) => {
    if (m === "register" && cleanPhone.length >= 10) {
      // keep phone
    }
    setView(m);
  };

  const handleRegister = async () => {
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      toast.error("Digite seu nome completo");
      return;
    }
    if (trimmedName.length > 100) {
      toast.error("Nome muito longo");
      return;
    }
    if (cleanPhone.length < 10) {
      toast.error("Digite um telefone válido com DDD");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("customers")
        .upsert(
          { store_id: storeId, name: trimmedName, phone: cleanPhone },
          { onConflict: "store_id,phone" }
        );

      if (error) throw error;

      login(trimmedName, cleanPhone);
      toast.success(`Cadastro realizado! Bem-vindo, ${trimmedName.split(" ")[0]}! 🎉`);
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao cadastrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Você saiu da sua conta");
    onOpenChange(false);
  };

  const innerContent = (
    <AnimatePresence mode="wait">
      {view === "login" && (
        <motion.div
          key="login"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Phone className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Entrar com telefone</h2>
            <p className="text-sm text-muted-foreground">
              Use seu número para acessar pedidos e promoções
            </p>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="(00) 00000-0000"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                className="pl-10 h-12 text-base"
                inputMode="tel"
              />
            </div>
            <Button onClick={handleLogin} disabled={loading} className="w-full h-12 text-base font-semibold">
              {loading ? "Buscando..." : "Continuar"}
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-3 text-muted-foreground">ou</span>
            </div>
          </div>

          <button
            onClick={() => { setView("register"); setPhone(""); setName(""); }}
            className="w-full text-center text-sm font-medium text-primary hover:underline"
          >
            Criar minha conta
          </button>

          <p className="text-[11px] text-center text-muted-foreground/70 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            Seus dados estão protegidos
          </p>
        </motion.div>
      )}

      {view === "register" && (
        <motion.div
          key="register"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Criar conta</h2>
            <p className="text-sm text-muted-foreground">
              Cadastre-se para acompanhar pedidos
            </p>
          </div>

          <div className="space-y-3">
            <Input
              placeholder="Seu nome completo"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 100))}
              maxLength={100}
              className="h-12 text-base"
              autoFocus
            />
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="(00) 00000-0000"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                onKeyDown={(e) => e.key === "Enter" && handleRegister()}
                className="pl-10 h-12 text-base"
                inputMode="tel"
              />
            </div>
            <Button onClick={handleRegister} disabled={loading} className="w-full h-12 text-base font-semibold">
              {loading ? "Cadastrando..." : "Criar conta"}
            </Button>
          </div>

          <button
            onClick={() => setView("login")}
            className="w-full flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Já tenho uma conta
          </button>
        </motion.div>
      )}

      {view === "profile" && (
        <motion.div
          key="profile"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          <div className="text-center space-y-3">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-lg">
              {customerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{customerName}</h2>
              <p className="text-sm text-muted-foreground">
                {formatPhone(customerPhone)}
              </p>
            </div>
          </div>

          {customerStats && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/50 rounded-xl p-3 text-center">
                <ShoppingBag className="w-5 h-5 mx-auto text-primary mb-1" />
                <p className="text-lg font-bold text-foreground">{customerStats.total_orders || 0}</p>
                <p className="text-xs text-muted-foreground">Pedidos</p>
              </div>
              <div className="bg-muted/50 rounded-xl p-3 text-center">
                <Star className="w-5 h-5 mx-auto text-primary mb-1" />
                <p className="text-lg font-bold text-foreground">
                  {customerStats.total_spent
                    ? `R$ ${customerStats.total_spent.toFixed(0)}`
                    : "R$ 0"}
                </p>
                <p className="text-xs text-muted-foreground">Total gasto</p>
              </div>
            </div>
          )}

          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full h-12 text-base font-medium text-destructive border-destructive/30 hover:bg-destructive/10"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair da conta
          </Button>

          <p className="text-[11px] text-center text-muted-foreground/70 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            Seus dados estão protegidos
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Mobile → Bottom sheet (NOT full-screen, same as original drawer style)
  if (isMobile) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-lg bg-card rounded-t-3xl shadow-xl max-h-[85vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>
              {/* Close button */}
              <div className="flex justify-end px-4">
                <button
                  onClick={() => onOpenChange(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              {/* Scrollable content */}
              <div className="px-6 pb-8 overflow-y-auto max-h-[70vh]">
                {innerContent}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  // Desktop → Dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] p-6">
        <div className="px-1 py-2">
          {innerContent}
        </div>
      </DialogContent>
    </Dialog>
  );
}
