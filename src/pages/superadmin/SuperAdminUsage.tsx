import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Database, Store, Image, FileText, ShoppingCart, Download } from "lucide-react";
import { usePagination } from "@/shared/hooks/usePagination";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { exportToCSV } from "@/shared/lib/csvExport";
import { toast } from "sonner";

interface StoreUsage {
  id: string;
  name: string;
  slug: string;
  orders_count: number;
  products_count: number;
  customers_count: number;
  banners_count: number;
  categories_count: number;
  total_items: number;
}

function UsageSummaryCards({ totals }: { totals: { orders: number; products: number; customers: number; banners: number; categories: number } }) {
  const items = [
    { icon: ShoppingCart, label: "Pedidos", value: totals.orders },
    { icon: FileText, label: "Produtos", value: totals.products },
    { icon: Database, label: "Clientes", value: totals.customers },
    { icon: Image, label: "Banners", value: totals.banners },
    { icon: Store, label: "Categorias", value: totals.categories },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {items.map(({ icon: Icon, label, value }) => (
        <Card key={label} className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function SuperAdminUsage() {
  const pagination = usePagination(25);

  const { data: storeUsage, isLoading } = useQuery({
    queryKey: ["superadmin-usage", pagination.page, pagination.pageSize],
    queryFn: async () => {
      // Count active stores
      const { count } = await supabase
        .from("stores")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);

      pagination.setTotalCount(count || 0);

      // Paginated stores
      const { data: stores } = await supabase
        .from("stores")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name")
        .range(pagination.from, pagination.to);

      const usageData: StoreUsage[] = await Promise.all(
        (stores || []).map(async (store) => {
          const [orders, products, customers, banners, categories] = await Promise.all([
            supabase.from("orders").select("*", { count: "exact", head: true }).eq("store_id", store.id),
            supabase.from("products").select("*", { count: "exact", head: true }).eq("store_id", store.id),
            supabase.from("customers").select("*", { count: "exact", head: true }).eq("store_id", store.id),
            supabase.from("banners").select("*", { count: "exact", head: true }).eq("store_id", store.id),
            supabase.from("categories").select("*", { count: "exact", head: true }).eq("store_id", store.id),
          ]);

          const o = orders.count || 0, p = products.count || 0, cu = customers.count || 0, b = banners.count || 0, ca = categories.count || 0;

          return {
            id: store.id, name: store.name, slug: store.slug,
            orders_count: o, products_count: p, customers_count: cu,
            banners_count: b, categories_count: ca, total_items: o + p + cu + b + ca,
          };
        })
      );

      return usageData.sort((a, b) => b.total_items - a.total_items);
    },
  });

  const totals = storeUsage?.reduce(
    (acc, s) => ({
      orders: acc.orders + s.orders_count, products: acc.products + s.products_count,
      customers: acc.customers + s.customers_count, banners: acc.banners + s.banners_count,
      categories: acc.categories + s.categories_count,
    }),
    { orders: 0, products: 0, customers: 0, banners: 0, categories: 0 }
  ) || { orders: 0, products: 0, customers: 0, banners: 0, categories: 0 };

  const maxUsage = storeUsage?.[0]?.total_items || 1;

  const handleExportCSV = () => {
    if (!storeUsage?.length) return;
    exportToCSV(
      storeUsage.map(s => ({
        loja: s.name, slug: s.slug, pedidos: s.orders_count,
        produtos: s.products_count, clientes: s.customers_count,
        categorias: s.categories_count, total: s.total_items,
      })),
      {
        filename: "uso_lojas_anoto",
        headers: { loja: "Loja", slug: "Slug", pedidos: "Pedidos", produtos: "Produtos", clientes: "Clientes", categorias: "Categorias", total: "Total" },
      }
    );
    toast.success("CSV exportado!");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="admin-page-header flex items-center justify-between">
        <div>
          <h1 className="admin-page-title text-2xl">Uso de Dados</h1>
          <p className="admin-page-description">Visualize quanto cada conta consome de recursos</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={!storeUsage?.length} className="gap-1.5">
          <Download className="w-4 h-4" /> CSV
        </Button>
      </div>

      <UsageSummaryCards totals={totals} />

      <Card className="admin-card">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Uso por Loja</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="admin-table-header">Loja</TableHead>
                <TableHead className="admin-table-header text-center">Pedidos</TableHead>
                <TableHead className="admin-table-header text-center">Produtos</TableHead>
                <TableHead className="admin-table-header text-center">Clientes</TableHead>
                <TableHead className="admin-table-header text-center">Categorias</TableHead>
                <TableHead className="admin-table-header">Uso Relativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
                      Carregando...
                    </div>
                  </TableCell>
                </TableRow>
              ) : storeUsage?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Nenhuma loja encontrada
                  </TableCell>
                </TableRow>
              ) : (
                storeUsage?.map((store) => (
                  <TableRow key={store.id}>
                    <TableCell className="admin-table-cell">
                      <div>
                        <p className="font-medium text-foreground">{store.name}</p>
                        <p className="text-xs text-muted-foreground">{store.slug}</p>
                      </div>
                    </TableCell>
                    <TableCell className="admin-table-cell text-center font-medium text-foreground">{store.orders_count}</TableCell>
                    <TableCell className="admin-table-cell text-center font-medium text-foreground">{store.products_count}</TableCell>
                    <TableCell className="admin-table-cell text-center font-medium text-foreground">{store.customers_count}</TableCell>
                    <TableCell className="admin-table-cell text-center font-medium text-foreground">{store.categories_count}</TableCell>
                    <TableCell className="admin-table-cell">
                      <div className="flex items-center gap-2">
                        <Progress value={(store.total_items / maxUsage) * 100} className="h-2 w-24" />
                        <span className="text-xs text-muted-foreground w-12">{store.total_items}</span>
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
