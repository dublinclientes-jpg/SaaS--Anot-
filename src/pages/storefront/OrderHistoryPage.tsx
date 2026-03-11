// Order History Page - Anotô SaaS
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import OrderHistoryContent from "@/components/storefront/OrderHistoryContent";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function OrderHistoryPage() {
  const { slug } = useParams();
  const [storeData, setStoreData] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    supabase
      .from("v_public_stores")
      .select("id, name")
      .eq("slug", slug)
      .single()
      .then(({ data }) => {
        if (data) setStoreData(data);
      });
  }, [slug]);

  return (
    <div className="min-h-screen bg-muted font-storefront antialiased">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border">
        <div className="container max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Link to={`/cardapio/${slug}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="font-bold">Meus Pedidos</h1>
            <p className="text-xs text-muted-foreground">Histórico de pedidos</p>
          </div>
        </div>
      </header>

      <main className="container max-w-lg mx-auto px-4 py-6">
        {storeData ? (
          <OrderHistoryContent storeId={storeData.id} storeName={storeData.name} />
        ) : null}
      </main>
    </div>
  );
}
