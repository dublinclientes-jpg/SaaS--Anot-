/**
 * UnifiedCategoryPage - Single entry point for ALL category types
 * Phase 1: Routes to the correct editor based on category type
 * Eliminates the need for separate /dashboard/category and /dashboard/standard-category routes
 */
import { useState, useEffect } from "react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy import editors to avoid bundling both when only one is needed
import CategoryEditorPage from "@/pages/dashboard/CategoryEditorPage";
import { StandardCategoryEditor } from "@/components/admin/StandardCategoryEditor";

export default function UnifiedCategoryPage() {
  const navigate = useNavigate();
  const { profile, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const modelParam = searchParams.get("model"); // 'pizza', 'standard', 'beverages'
  const templateParam = searchParams.get("template");

  const [storeId, setStoreId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [resolvedType, setResolvedType] = useState<"pizza" | "standard" | "beverages" | null>(null);

  // Load store and resolve category type
  useEffect(() => {
    const init = async () => {
      try {
        if (authLoading) return;
        
        if (!profile?.store_id) {
          navigate("/dashboard/products", { replace: true });
          return;
        }

        setStoreId(profile.store_id);

        // If editing, fetch category type from DB
        if (editId) {
          const { data: category } = await supabase
            .from("categories")
            .select("category_type")
            .eq("id", editId)
            .single();

          if (category) {
            const type = category.category_type as string;
            if (type === "pizza") {
              setResolvedType("pizza");
            } else if (type === "beverages") {
              setResolvedType("beverages");
            } else {
              setResolvedType("standard");
            }
          } else {
            navigate("/dashboard/products", { replace: true });
            return;
          }
        } else if (modelParam) {
          // New category - use model param
          if (modelParam === "pizza") {
            setResolvedType("pizza");
          } else if (modelParam === "beverages") {
            setResolvedType("beverages");
          } else {
            setResolvedType("standard");
          }
        } else {
          navigate("/dashboard/products", { replace: true });
          return;
        }
      } catch (error) {
        console.error("Error initializing category editor:", error);
        navigate("/dashboard/products", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [editId, modelParam, navigate, authLoading, profile?.store_id]);

  // Loading skeleton
  if (loading || !resolvedType) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="bg-card border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="w-5 h-5 rounded" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
        </div>
        <div className="flex-1 p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  // Pizza → render CategoryEditorPage (it handles its own URL params)
  if (resolvedType === "pizza") {
    return <CategoryEditorPage />;
  }

  // Standard/Beverages → render StandardCategoryEditor
  if (!storeId) return null;

  const getTemplate = (): string | undefined => {
    if (resolvedType === "beverages") return "bebidas";
    return templateParam || undefined;
  };

  return (
    <StandardCategoryEditor
      editId={editId}
      storeId={storeId}
      onClose={() => navigate("/dashboard/products")}
      template={getTemplate()}
      categoryType={resolvedType}
    />
  );
}
