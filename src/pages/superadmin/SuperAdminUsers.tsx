import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, User, Store, Mail, Calendar, Download } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { usePagination } from "@/shared/hooks/usePagination";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { exportToCSV } from "@/shared/lib/csvExport";
import { toast } from "sonner";

interface UserWithStore {
  id: string;
  email: string;
  full_name: string | null;
  store_id: string | null;
  store_name: string | null;
  is_owner: boolean;
  created_at: string;
}

export default function SuperAdminUsers() {
  const [search, setSearch] = useState("");
  const pagination = usePagination(25);

  const { data: users, isLoading } = useQuery({
    queryKey: ["superadmin-users", pagination.page, pagination.pageSize, search],
    queryFn: async () => {
      // Count query
      let countQuery = supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      if (search) {
        countQuery = countQuery.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);
      }

      const { count } = await countQuery;
      pagination.setTotalCount(count || 0);

      // Data query with pagination
      let dataQuery = supabase
        .from("profiles")
        .select("id, email, full_name, store_id, is_owner, created_at")
        .order("created_at", { ascending: false })
        .range(pagination.from, pagination.to);

      if (search) {
        dataQuery = dataQuery.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);
      }

      const { data: profilesData, error } = await dataQuery;
      if (error) throw error;

      // Batch fetch store names
      const storeIds = [...new Set((profilesData || []).map(p => p.store_id).filter(Boolean))];
      const storeMap = new Map<string, string>();

      if (storeIds.length > 0) {
        const { data: storesData } = await supabase
          .from("stores")
          .select("id, name")
          .in("id", storeIds as string[]);
        storesData?.forEach(s => storeMap.set(s.id, s.name));
      }

      return (profilesData || []).map(profile => ({
        ...profile,
        store_name: profile.store_id ? storeMap.get(profile.store_id) || null : null,
      })) as UserWithStore[];
    },
  });

  const handleExportCSV = () => {
    if (!users?.length) return;
    exportToCSV(
      users.map(u => ({
        nome: u.full_name || "Sem nome",
        email: u.email,
        loja: u.store_name || "—",
        tipo: u.is_owner ? "Proprietário" : "Usuário",
        criado_em: new Date(u.created_at).toLocaleDateString("pt-BR"),
      })),
      {
        filename: "usuarios_anoto",
        headers: { nome: "Nome", email: "Email", loja: "Loja", tipo: "Tipo", criado_em: "Criado em" },
      }
    );
    toast.success("CSV exportado!");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="admin-page-header flex items-center justify-between">
        <div>
          <h1 className="admin-page-title text-2xl">Gerenciar Usuários</h1>
          <p className="admin-page-description">{pagination.totalCount} usuários cadastrados</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={!users?.length} className="gap-1.5">
          <Download className="w-4 h-4" /> CSV
        </Button>
      </div>

      <Card className="admin-card">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); pagination.resetPage(); }}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="admin-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="admin-table-header">Usuário</TableHead>
                <TableHead className="admin-table-header">Email</TableHead>
                <TableHead className="admin-table-header">Loja</TableHead>
                <TableHead className="admin-table-header text-center">Tipo</TableHead>
                <TableHead className="admin-table-header text-center">Criado em</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
                      Carregando...
                    </div>
                  </TableCell>
                </TableRow>
              ) : users?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhum usuário encontrado
                  </TableCell>
                </TableRow>
              ) : (
                users?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="admin-table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium text-foreground">{user.full_name || "Sem nome"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="w-3 h-3" />
                        {user.email}
                      </div>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      {user.store_name ? (
                        <div className="flex items-center gap-2 text-sm text-foreground">
                          <Store className="w-3 h-3 text-muted-foreground" />
                          {user.store_name}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="admin-table-cell text-center">
                      <Badge className={cn("text-xs", user.is_owner ? "bg-primary/20 text-primary hover:bg-primary/20" : "bg-muted text-muted-foreground hover:bg-muted")}>
                        {user.is_owner ? "Proprietário" : "Usuário"}
                      </Badge>
                    </TableCell>
                    <TableCell className="admin-table-cell text-center">
                      <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {new Date(user.created_at).toLocaleDateString("pt-BR")}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <div className="px-4 pb-3">
            <PaginationControls pagination={pagination} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
