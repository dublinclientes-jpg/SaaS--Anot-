import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useActiveRestaurant } from "@/hooks/useActiveRestaurant";
import { validateStrongPassword } from "@/shared/lib/validators";

import { StaffTable } from "@/components/staff/StaffTable";
import { StaffFormDialog } from "@/components/staff/StaffFormDialog";
import { PermissionsDialog } from "@/components/staff/PermissionsDialog";
import type { StaffMember, StaffPermissions } from "@/components/staff/types";

export default function StaffManagementPage() {
  const { restaurantId } = useActiveRestaurant();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [formData, setFormData] = useState({ name: "", cpf: "", role: "garcom" as "admin" | "garcom", password: "" });
  const [permissions, setPermissions] = useState<Omit<StaffPermissions, "id">>({
    can_open_cashier: false, can_close_cashier: false, can_cancel_orders: false,
    can_apply_discounts: false, can_view_reports: false, can_finalize_sales: true,
  });

  const { data: staffMembers = [], isLoading } = useQuery({
    queryKey: ["store-staff", restaurantId],
    queryFn: async () => {
      if (!restaurantId) return [];
      const { data, error } = await supabase
        .from("store_staff")
        .select(`id, name, cpf, role, is_active, is_deleted, created_at, last_login_at, created_by, permissions:staff_permissions(*)`)
        .eq("store_id", restaurantId).eq("is_deleted", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(staff => ({ ...staff, permissions: staff.permissions?.[0] || null })) as StaffMember[];
    },
    enabled: !!restaurantId,
  });

  const createStaffMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!restaurantId) throw new Error("Restaurante não encontrado");
      const response = await fetch(
        `https://wxiyjvtqgvbvcscbxxnq.supabase.co/functions/v1/staff-auth?action=create-staff`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4aXlqdnRxZ3ZidmNzY2J4eG5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxOTcxNjAsImV4cCI6MjA4MTc3MzE2MH0.03PrYEvv8xUUM-UVge_S4Kapo6RUBYkk5W0XPcxRg68' },
          body: JSON.stringify({ store_id: restaurantId, name: data.name, cpf: data.cpf.replace(/\D/g, ""), role: data.role, password: data.password }),
        }
      );
      const result = await response.json();
      if (!response.ok || result.error) throw new Error(result.error || 'Erro ao criar usuário');
      return { staff: result.staff };
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["store-staff"] }); setShowCreateModal(false); setFormData({ name: "", cpf: "", role: "garcom", password: "" }); toast.success("Usuário criado com sucesso!"); },
    onError: (error: any) => { toast.error(error.message?.includes("duplicate") || error.message?.includes("CPF já cadastrado") ? "CPF já cadastrado para esta loja" : error.message || "Erro ao criar usuário"); },
  });

  const updateStaffMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<StaffMember> & { password?: string } }) => {
      if (!restaurantId) throw new Error("Restaurante não encontrado");
      if (data.password && data.password.length >= 6) {
        const response = await fetch(
          `https://wxiyjvtqgvbvcscbxxnq.supabase.co/functions/v1/staff-auth?action=update-password`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4aXlqdnRxZ3ZidmNzY2J4eG5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxOTcxNjAsImV4cCI6MjA4MTc3MzE2MH0.03PrYEvv8xUUM-UVge_S4Kapo6RUBYkk5W0XPcxRg68' },
            body: JSON.stringify({ staff_id: id, password: data.password }),
          }
        );
        const result = await response.json();
        if (!response.ok || result.error) throw new Error(result.error || 'Erro ao atualizar senha');
      }
      const updateData: Record<string, unknown> = {};
      if (data.name) updateData.name = data.name;
      if (data.role) updateData.role = data.role;
      if (Object.keys(updateData).length > 0) {
        const { error } = await supabase.from("store_staff").update(updateData).eq("id", id);
        if (error) throw error;
      }
      await (supabase.from("audit_logs") as any).insert({
        store_id: restaurantId, action: "UPDATE_USER", module: "staff", record_id: id,
        details: { name: data.name, role: data.role, password_changed: !!data.password },
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["store-staff"] }); setShowEditModal(false); setSelectedStaff(null); toast.success("Usuário atualizado!"); },
    onError: (error: any) => { toast.error(error.message || "Erro ao atualizar usuário"); },
  });

  const updatePermissionsMutation = useMutation({
    mutationFn: async ({ staffId, perms }: { staffId: string; perms: Omit<StaffPermissions, "id"> }) => {
      if (!restaurantId) throw new Error("Restaurante não encontrado");
      const { error } = await supabase.from("staff_permissions").update(perms).eq("staff_id", staffId);
      if (error) throw error;
      await (supabase.from("audit_logs") as any).insert({
        store_id: restaurantId, action: "UPDATE_PERMISSIONS", module: "staff", record_id: staffId, details: perms as Record<string, unknown>,
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["store-staff"] }); setShowPermissionsModal(false); setSelectedStaff(null); toast.success("Permissões atualizadas!"); },
    onError: () => { toast.error("Erro ao atualizar permissões"); },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      if (!restaurantId) throw new Error("Restaurante não encontrado");
      const { error } = await supabase.from("store_staff").update({ is_active: isActive }).eq("id", id);
      if (error) throw error;
      await supabase.from("audit_logs").insert({ store_id: restaurantId, action: isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER", module: "staff", record_id: id });
    },
    onSuccess: (_, { isActive }) => { queryClient.invalidateQueries({ queryKey: ["store-staff"] }); toast.success(isActive ? "Usuário ativado!" : "Usuário desativado!"); },
    onError: () => { toast.error("Erro ao alterar status"); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!restaurantId) throw new Error("Restaurante não encontrado");
      const { error } = await supabase.from("store_staff").update({ is_deleted: true, is_active: false }).eq("id", id);
      if (error) throw error;
      await supabase.from("audit_logs").insert({ store_id: restaurantId, action: "DELETE_USER", module: "staff", record_id: id });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["store-staff"] }); toast.success("Usuário removido!"); },
    onError: () => { toast.error("Erro ao remover usuário"); },
  });

  const filteredStaff = staffMembers.filter(staff => {
    const matchesSearch = staff.name.toLowerCase().includes(searchTerm.toLowerCase()) || staff.cpf.includes(searchTerm.replace(/\D/g, ""));
    const matchesRole = roleFilter === "all" || staff.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleEditClick = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setFormData({ name: staff.name, cpf: staff.cpf, role: staff.role, password: "" });
    setShowEditModal(true);
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="w-6 h-6" /> Garçons</h1>
          <p className="text-muted-foreground mt-1">Gerencie os garçons do App do Garçom</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="gap-2"><Plus className="w-4 h-4" /> Novo Garçom</Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Buscar por nome ou CPF..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Filtrar por cargo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="garcom">Garçom</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <StaffTable
        staff={filteredStaff}
        isLoading={isLoading}
        onEdit={handleEditClick}
        onToggleActive={(id, isActive) => toggleActiveMutation.mutate({ id, isActive })}
        onDelete={(id) => deleteMutation.mutate(id)}
      />

      <StaffFormDialog
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        mode="create"
        formData={formData}
        onFormChange={(partial) => setFormData(prev => ({ ...prev, ...partial }))}
        onSubmit={() => createStaffMutation.mutate(formData)}
        isPending={createStaffMutation.isPending}
      />

      <StaffFormDialog
        open={showEditModal}
        onOpenChange={setShowEditModal}
        mode="edit"
        formData={formData}
        onFormChange={(partial) => setFormData(prev => ({ ...prev, ...partial }))}
        onSubmit={() => {
          if (!selectedStaff) return;
          const updateData: Record<string, unknown> = { name: formData.name, role: formData.role };
          if (formData.password && validateStrongPassword(formData.password).isValid) updateData.password = formData.password;
          updateStaffMutation.mutate({ id: selectedStaff.id, data: updateData as Partial<StaffMember> & { password?: string } });
        }}
        isPending={updateStaffMutation.isPending}
      />

      <PermissionsDialog
        open={showPermissionsModal}
        onOpenChange={setShowPermissionsModal}
        staffName={selectedStaff?.name || ""}
        permissions={permissions}
        onPermissionChange={(key, value) => setPermissions(prev => ({ ...prev, [key]: value }))}
        onSave={() => selectedStaff && updatePermissionsMutation.mutate({ staffId: selectedStaff.id, perms: permissions })}
        isPending={updatePermissionsMutation.isPending}
      />
    </div>
  );
}
