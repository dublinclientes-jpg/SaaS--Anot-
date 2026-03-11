import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useNavigate, useOutletContext, Outlet, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { setCachedStore } from "@/shared/lib/storefrontCache";
import { evictImageCacheByPrefix } from "@/shared/lib/imageCache";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WeeklySchedule, DEFAULT_SCHEDULE } from "@/components/admin/WeeklyScheduleEditor";
import { parseSchedule } from "@/shared/lib/scheduleUtils";
import { toast } from "sonner";
import { Loader2, Save, Clock, Phone, Store, Truck, Printer, AlertTriangle, Settings, PanelLeft, User, UserCog, Activity } from "lucide-react";
import { generateStoreSlug } from "@/shared/lib/utils";
import { cn } from "@/shared/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { validateField, settingsValidationSchema } from "@/hooks/useFormValidation";

// ─── Types ───────────────────────────────────────────────────

export interface StoreSettings {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  banner_url: string | null;
  banner_mobile_url: string | null;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  open_hour: number;
  close_hour: number;
  is_open_override: boolean | null;
  phone: string;
  whatsapp: string;
  instagram: string;
  address: string;
  google_maps_link: string;
  about_us: string;
  pix_key: string;
  estimated_prep_time: number;
  estimated_delivery_time: number;
  delivery_fee: number;
  min_order_value: number;
  schedule: WeeklySchedule;
  use_comanda_mode: boolean;
  sidebar_color: string;
  printnode_printer_id: string | null;
  printnode_auto_print: boolean;
  printnode_max_retries: number;
  printer_width: '58mm' | '80mm' | 'a4';
  print_footer_message: string | null;
  carousel_enabled: boolean;
  carousel_interval: number;
}

/** Context passed to all settings sub-routes via useOutletContext */
export interface SettingsOutletContext {
  settings: StoreSettings;
  setSettings: (s: StoreSettings) => void;
  getStatusLabel: () => string;
  syncCustomColor: boolean;
  setSyncCustomColor: (v: boolean) => void;
  setSidebarColorPreview: ((color: string | null) => void) | undefined;
}

interface DashboardOutletContext {
  refreshStore?: () => Promise<void> | void;
  setSidebarColorPreview?: (color: string | null) => void;
}

// ─── Tab Config ──────────────────────────────────────────────

const TABS = [
  { id: "geral", path: "/dashboard/settings", icon: Store, label: "Geral", desc: "Marca e identidade" },
  { id: "operacao", path: "/dashboard/settings/operation", icon: Clock, label: "Operação", desc: "Horários e status" },
  { id: "delivery", path: "/dashboard/settings/delivery", icon: Truck, label: "Delivery", desc: "Taxas e áreas" },
  { id: "contato", path: "/dashboard/settings/contact", icon: Phone, label: "Contato", desc: "Telefone e endereço" },
  { id: "personalizar", path: "/dashboard/settings/customize", icon: PanelLeft, label: "Painel", desc: "Tema do admin" },
  { id: "impressao", path: "/dashboard/settings/printing", icon: Printer, label: "Impressão", desc: "Configurar impressora" },
  { id: "perfil", path: "/dashboard/settings/profile", icon: User, label: "Minha Conta", desc: "Dados e senha" },
] as const;

const ADMIN_SHORTCUTS = [
  { icon: UserCog, label: "Garçons", desc: "Gerenciar equipe", path: '/dashboard/staff', color: "bg-purple-500/10 text-purple-600" },
  { icon: Activity, label: "Auditoria", desc: "Histórico", path: '/dashboard/audit', color: "bg-blue-500/10 text-blue-600" },
  { icon: Settings, label: "App Garçom", desc: "Login funcionários", path: '/funcionario', external: true, color: "bg-emerald-500/10 text-emerald-600" },
];

// ─── Layout Component ────────────────────────────────────────

export default function SettingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshStore, setSidebarColorPreview } = useOutletContext<DashboardOutletContext>();
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [originalSettings, setOriginalSettings] = useState<StoreSettings | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const [syncCustomColor, setSyncCustomColor] = useState(false);

  // Validation
  const validationErrors = useMemo(() => {
    if (!settings) return {};
    const errors: Record<string, string | null> = {};
    for (const [field, rules] of Object.entries(settingsValidationSchema)) {
      errors[field] = validateField((settings as any)[field], rules);
    }
    return errors;
  }, [settings]);

  const hasValidationErrors = useMemo(() => Object.values(validationErrors).some(e => e !== null), [validationErrors]);

  // Active tab from URL
  const activeTab = useMemo(() => {
    const tab = TABS.find(t => t.path === location.pathname);
    return tab || TABS[0];
  }, [location.pathname]);

  const handleTabClick = useCallback((path: string) => {
    if (hasUnsavedChanges()) {
      setPendingNavigation(() => () => navigate(path));
      setShowUnsavedDialog(true);
    } else {
      navigate(path);
    }
  }, [navigate]);

  // ─── Data Fetching ──────────────────────────────────────────

  useEffect(() => { fetchSettings(); }, [profile?.store_id]);

  const fetchSettings = async () => {
    try {
      const storeId = profile?.store_id;
      if (!storeId) { setLoading(false); return; }
      const { data, error } = await supabase.from("stores").select("*").eq("id", storeId).single();
      if (error) throw error;
      const settingsData: StoreSettings = {
        id: data.id, name: data.name, slug: data.slug, logo_url: data.logo_url, banner_url: data.banner_url, banner_mobile_url: (data as any).banner_mobile_url || null,
        primary_color: data.primary_color || "#dc2626", secondary_color: data.secondary_color || "#f97316",
        font_family: (data as any).font_family || "Inter", open_hour: data.open_hour || 8, close_hour: data.close_hour || 22,
        is_open_override: data.is_open_override, phone: data.phone || "", whatsapp: data.whatsapp || "",
        instagram: data.instagram || "", address: data.address || "", google_maps_link: (data as any).google_maps_link || "",
        about_us: (data as any).about_us || "", pix_key: data.pix_key || "",
        estimated_prep_time: (data as any).estimated_prep_time || 25, estimated_delivery_time: (data as any).estimated_delivery_time || 20,
        delivery_fee: data.delivery_fee ?? 5, min_order_value: data.min_order_value ?? 0,
        schedule: parseSchedule((data as any).schedule), use_comanda_mode: (data as any).use_comanda_mode ?? true,
        sidebar_color: (data as any).sidebar_color || "amber",
        printnode_printer_id: (data as any).printnode_printer_id || null, printnode_auto_print: (data as any).printnode_auto_print ?? false,
        printnode_max_retries: (data as any).printnode_max_retries ?? 2, printer_width: (data as any).printer_width || '80mm',
        print_footer_message: (data as any).print_footer_message || null,
        carousel_enabled: (data as any).carousel_enabled ?? false,
        carousel_interval: (data as any).carousel_interval ?? 4,
      };
      setSettings(settingsData);
      setOriginalSettings(settingsData);
    } catch { toast.error("Erro ao carregar configurações"); } finally { setLoading(false); }
  };

  // ─── Unsaved Changes ──────────────────────────────────────────

  const hasUnsavedChanges = useCallback(() => {
    if (!settings || !originalSettings) return false;
    return JSON.stringify(settings) !== JSON.stringify(originalSettings);
  }, [settings, originalSettings]);

  useEffect(() => {
    return () => setSidebarColorPreview?.(null);
  }, [setSidebarColorPreview]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => { if (hasUnsavedChanges()) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // ─── Save ──────────────────────────────────────────────────

  const handleSave = async () => {
    if (!settings) return;
    if (hasValidationErrors) { toast.error("Corrija os erros antes de salvar"); return; }
    const newSlug = generateStoreSlug(settings.name, settings.id);
    setSaving(true);
    try {
      const { error } = await supabase.from("stores").update({
        name: settings.name, slug: newSlug, logo_url: settings.logo_url, banner_url: settings.banner_url, banner_mobile_url: settings.banner_mobile_url,
        primary_color: settings.primary_color, secondary_color: settings.secondary_color, font_family: settings.font_family,
        open_hour: settings.open_hour, close_hour: settings.close_hour, is_open_override: settings.is_open_override,
        phone: settings.phone, whatsapp: settings.whatsapp, instagram: settings.instagram, address: settings.address,
        google_maps_link: settings.google_maps_link, about_us: settings.about_us, pix_key: settings.pix_key,
        estimated_prep_time: settings.estimated_prep_time, estimated_delivery_time: settings.estimated_delivery_time,
        delivery_fee: settings.delivery_fee, min_order_value: settings.min_order_value, schedule: settings.schedule,
        use_comanda_mode: settings.use_comanda_mode, sidebar_color: settings.sidebar_color,
        printnode_printer_id: settings.printnode_printer_id, printnode_auto_print: settings.printnode_auto_print,
        printnode_max_retries: settings.printnode_max_retries, printer_width: settings.printer_width,
        print_footer_message: settings.print_footer_message,
        carousel_enabled: settings.carousel_enabled, carousel_interval: settings.carousel_interval,
      } as any).eq("id", settings.id);
      if (error) throw error;
      const updatedSettings = { ...settings, slug: newSlug };
      setSettings(updatedSettings);
      setOriginalSettings(updatedSettings);
      setSidebarColorPreview?.(null);
      await Promise.resolve(refreshStore?.());

      const storefrontCacheData = {
        id: updatedSettings.id, name: updatedSettings.name, slug: newSlug,
        logo_url: updatedSettings.logo_url, banner_url: updatedSettings.banner_url,
        primary_color: updatedSettings.primary_color, secondary_color: updatedSettings.secondary_color,
        font_family: updatedSettings.font_family, address: updatedSettings.address,
        phone: updatedSettings.phone, whatsapp: updatedSettings.whatsapp,
        instagram: updatedSettings.instagram, about_us: updatedSettings.about_us,
        google_maps_link: updatedSettings.google_maps_link, open_hour: updatedSettings.open_hour,
        close_hour: updatedSettings.close_hour, is_open_override: updatedSettings.is_open_override,
        schedule: updatedSettings.schedule, min_order_value: updatedSettings.min_order_value,
        delivery_fee: updatedSettings.delivery_fee, estimated_prep_time: updatedSettings.estimated_prep_time,
        estimated_delivery_time: updatedSettings.estimated_delivery_time,
      };

      if (originalSettings?.logo_url && originalSettings.logo_url !== updatedSettings.logo_url) {
        evictImageCacheByPrefix(originalSettings.logo_url);
      }
      if (originalSettings?.banner_url && originalSettings.banner_url !== updatedSettings.banner_url) {
        evictImageCacheByPrefix(originalSettings.banner_url);
      }

      queryClient.setQueryData(["store", newSlug], storefrontCacheData);
      if (settings.slug && settings.slug !== newSlug) {
        queryClient.setQueryData(["store", settings.slug], storefrontCacheData);
      }
      queryClient.invalidateQueries({ queryKey: ["store"], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ["store-content"], refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ["superadmin-stores"] });
      if (newSlug) setCachedStore(newSlug, storefrontCacheData);
      if (settings.slug && settings.slug !== newSlug) setCachedStore(settings.slug, storefrontCacheData);

      toast.success("Configurações salvas com sucesso!");
    } catch { toast.error("Erro ao salvar configurações"); } finally { setSaving(false); }
  };

  const getStatusLabel = useCallback(() => {
    if (settings?.is_open_override === true) return "🟢 Aberto (forçado)";
    if (settings?.is_open_override === false) return "🔴 Fechado (forçado)";
    const currentHour = new Date().getHours();
    const isOpen = currentHour >= (settings?.open_hour || 8) && currentHour < (settings?.close_hour || 22);
    return isOpen ? "🟢 Aberto (automático)" : "🔴 Fechado (automático)";
  }, [settings?.is_open_override, settings?.open_hour, settings?.close_hour]);

  // ─── Loading / Empty ──────────────────────────────────────

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!settings) return <div className="text-center py-12"><p className="text-muted-foreground">Loja não encontrada</p></div>;

  // Show save button only for store-settings tabs (not profile)
  const isProfileTab = location.pathname.endsWith("/profile");

  // ─── Outlet Context ──────────────────────────────────────

  const outletContext: SettingsOutletContext = {
    settings,
    setSettings,
    getStatusLabel,
    syncCustomColor,
    setSyncCustomColor,
    setSidebarColorPreview,
  };

  return (
    <div className="space-y-4">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm -mx-2.5 md:-mx-5 px-2.5 md:px-5 py-3 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">Configurações</h1>
            <p className="text-xs text-muted-foreground">Gerencie todos os detalhes do seu restaurante</p>
          </div>
          <div className="flex items-center gap-2">
            {!isProfileTab && hasUnsavedChanges() && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="font-medium">Não salvo</span>
              </div>
            )}
            {!isProfileTab && (
              <Button onClick={handleSave} disabled={saving || !hasUnsavedChanges()} size="sm" className="h-8 text-xs gap-1.5">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {hasUnsavedChanges() ? "Salvar" : "Salvo ✓"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={showUnsavedDialog} onOpenChange={setShowUnsavedDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alterações não salvas</AlertDialogTitle>
            <AlertDialogDescription>Você tem alterações que não foram salvas. Deseja sair sem salvar?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowUnsavedDialog(false); pendingNavigation?.(); setPendingNavigation(null); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Sair sem salvar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mobile tab selector */}
      <div className="md:hidden space-y-3">
        <Select value={activeTab.path} onValueChange={(path) => handleTabClick(path)}>
          <SelectTrigger className="h-10 text-xs">
            <div className="flex items-center gap-2">
              <activeTab.icon className="w-4 h-4 text-primary" />
              <SelectValue>{activeTab.label}</SelectValue>
            </div>
          </SelectTrigger>
          <SelectContent>
            {TABS.map(tab => (
              <SelectItem key={tab.id} value={tab.path} className="text-xs">
                <div className="flex items-center gap-2">
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span className="text-muted-foreground ml-1">— {tab.desc}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2.5 px-1">
          <activeTab.icon className="w-4.5 h-4.5 text-primary flex-shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-foreground">{activeTab.label}</h2>
            <p className="text-xs text-muted-foreground">{activeTab.desc}</p>
          </div>
        </div>
      </div>

      {/* Desktop Card Layout */}
      <div className="hidden md:block">
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="flex min-h-[65vh]">
            {/* Sidebar */}
            <nav className="w-52 flex-shrink-0 border-r border-border bg-muted/30 py-3 flex flex-col">
              <div className="space-y-0.5 px-2 flex-1">
                {TABS.map(tab => {
                  const isActive = activeTab.id === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabClick(tab.path)}
                      className={cn(
                        "flex items-center gap-2.5 w-full px-3 py-2.5 text-left transition-all relative rounded-lg",
                        isActive
                          ? "bg-background text-foreground font-semibold shadow-sm"
                          : "hover:bg-background/60 text-foreground"
                      )}
                    >
                      {isActive && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-primary rounded-r-full" />
                      )}
                      <tab.icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-primary" : "text-foreground/60")} />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs block truncate">{tab.label}</span>
                        <span className={cn("text-[10px] block truncate", isActive ? "text-primary/70" : "text-foreground/50")}>{tab.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Admin shortcuts */}
              <div className="px-2 pt-2 mt-2 border-t border-border/50">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-1.5">Admin</p>
                {ADMIN_SHORTCUTS.map(item => (
                  <button
                    key={item.label}
                    onClick={() => item.external ? window.open(item.path, '_blank') : navigate(item.path)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-left hover:bg-background/60 transition-colors w-full group"
                  >
                    <div className={cn("w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0", item.color)}>
                      <item.icon className="w-3 h-3" />
                    </div>
                    <span className="text-[11px] text-foreground/70 group-hover:text-foreground truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </nav>

            {/* Content Area */}
            <div className="flex-1 min-w-0 p-5 overflow-y-auto">
              <div className="mb-5 pb-3 border-b border-border/50">
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <activeTab.icon className="w-4 h-4 text-primary" />
                  {activeTab.label}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">{activeTab.desc}</p>
              </div>

              <Suspense fallback={<div className="flex items-center justify-center h-32"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
                <Outlet context={outletContext} />
              </Suspense>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile content */}
      <div className="md:hidden">
        <Suspense fallback={<div className="flex items-center justify-center h-32"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
          <Outlet context={outletContext} />
        </Suspense>
      </div>

      {/* Mobile admin shortcuts */}
      <div className="md:hidden">
        <p className="text-xs font-semibold text-muted-foreground mb-2">Administração</p>
        <div className="grid grid-cols-3 gap-2">
          {ADMIN_SHORTCUTS.map(item => (
            <Card key={item.label} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => item.external ? window.open(item.path, '_blank') : navigate(item.path)}>
              <CardContent className="flex flex-col items-center gap-1.5 p-3">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", item.color)}>
                  <item.icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-medium text-center">{item.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
