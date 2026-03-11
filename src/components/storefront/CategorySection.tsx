import { forwardRef } from "react";
import ProductGrid from "./ProductGrid";
import { PizzaSizeGrid } from "./PizzaSizeGrid";
import { StandardCategoryGrid } from "./StandardCategoryGrid";
import { BeverageTypesGrid } from "./BeverageTypesGrid";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promotional_price: number | null;
  image_url: string | null;
  isVirtualProduct?: boolean;
  is_featured?: boolean | null;
  primaryOptionId?: string;
  stock_quantity?: number | null;
  min_stock_alert?: number | null;
  has_stock_control?: boolean | null;
}

interface CategorySectionProps {
  categoryId: string;
  categoryName: string;
  categoryType: string | null;
  categoryImageUrl?: string | null;
  displayMode?: "list" | "cards";
  allowQuantitySelector?: boolean;
  storeId: string;
  isStoreOpen: boolean;
  products: Product[];
  updatedProductIds?: Set<string>;
  onProductClick: (product: Product) => void;
  onPizzaSizeSelect: (sizeId: string, sizeName: string, maxFlavors: number, basePrice: number, imageUrl: string | null) => void;
  onStandardItemSelect: (item: any, size: any, price: number, quantity: number) => void;
}

const CategorySection = forwardRef<HTMLDivElement, CategorySectionProps>(({
  categoryId,
  categoryName,
  categoryType,
  categoryImageUrl,
  displayMode = "list",
  allowQuantitySelector,
  storeId,
  isStoreOpen,
  products,
  updatedProductIds,
  onProductClick,
  onPizzaSizeSelect,
  onStandardItemSelect,
}, ref) => {
  const isPizza = categoryType === "pizza";
  const isStandard = categoryType === "standard";
  const isBeverages = categoryType === "beverages";

  return (
    <section ref={ref} id={`category-${categoryId}`} className="scroll-mt-32">
      {/* Category Title */}
      <div className="px-4 pt-6 pb-2">
        <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2.5">
          <span className="text-primary text-xl">›</span>
          {categoryName}
        </h2>
      </div>

      {/* Category Content */}
      {isPizza ? (
        <PizzaSizeGrid
          categoryId={categoryId}
          storeId={storeId}
          displayMode="list"
          onSizeSelect={onPizzaSizeSelect}
        />
      ) : isStandard ? (
        <StandardCategoryGrid
          categoryId={categoryId}
          storeId={storeId}
          displayMode="list"
          allowQuantitySelector={allowQuantitySelector}
          onItemSelect={onStandardItemSelect}
        />
      ) : isBeverages ? (
        <BeverageTypesGrid
          categoryId={categoryId}
          storeId={storeId}
          isStoreOpen={isStoreOpen}
        />
      ) : (
        <ProductGrid
          products={products}
          onProductClick={onProductClick}
          updatedProductIds={updatedProductIds}
          storeId={storeId}
          showFavorites={true}
          displayMode="list"
        />
      )}
    </section>
  );
});

CategorySection.displayName = "CategorySection";

export default CategorySection;
