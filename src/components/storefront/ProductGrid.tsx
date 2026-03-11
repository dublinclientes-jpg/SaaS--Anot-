// Product Grid - Base44 Exact Style
import { formatCurrency } from "@/shared/lib/formatters";
import { memo, useMemo } from "react";
import { FavoriteButton } from "./FavoriteButton";
import { useFavorites } from "@/hooks/useFavorites";
import { Plus } from "lucide-react";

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

interface ProductGridProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  updatedProductIds?: Set<string>;
  storeId?: string;
  showFavorites?: boolean;
  filterFavoritesOnly?: boolean;
  displayMode?: "list" | "cards";
  fallbackImageUrl?: string | null;
}

// List Mode Card - Base44 Style (horizontal layout)
const ListProductCard = memo(function ListProductCard({
  product,
  index,
  onClick,
  isFavorite,
  onToggleFavorite,
  showFavorites,
  fallbackImageUrl,
}: {
  product: Product;
  index: number;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  showFavorites: boolean;
  fallbackImageUrl?: string | null;
}) {
  const hasPromo = product.promotional_price !== null && product.promotional_price < product.price;
  const displayPrice = hasPromo ? product.promotional_price! : product.price;
  const isVirtual = product.isVirtualProduct;
  
  const hasStockControl = product.has_stock_control || product.id.startsWith('inv-');
  const isOutOfStock = hasStockControl && 
    product.stock_quantity !== null && 
    product.stock_quantity !== undefined &&
    product.stock_quantity <= 0;

  return (
    <div
      className={`
        flex w-full cursor-pointer
        bg-card rounded-lg border border-border/50 shadow-md ring-1 ring-border/30
        transition-all duration-200 overflow-hidden
        ${isOutOfStock ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onClick={() => !isOutOfStock && onClick()}
    >
      {/* Content - Left Side */}
      <div className="flex flex-col justify-between flex-1 p-3">
        <div className="space-y-1.5">
          {/* Featured Badge */}
          {product.is_featured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold w-fit">
              🔥 Mais pedido
            </span>
          )}
          {/* Title */}
          <h3 className="text-base font-medium leading-6 text-foreground line-clamp-2">
            {product.name}
          </h3>
          
          {/* Description */}
          {product.description && (
            <p className="text-sm font-light text-muted-foreground line-clamp-3 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>
        
        {/* Price */}
        <div className="mt-3 flex items-center gap-2">
          {hasPromo && (
            <span className="text-muted-foreground/60 line-through text-sm">
              {formatCurrency(product.price)}
            </span>
          )}
          <span className={`text-base ${hasPromo ? 'text-destructive font-medium' : 'text-foreground'}`}>
            {formatCurrency(displayPrice)}
          </span>
        </div>
      </div>

      {/* Image - Right Side */}
      <div className="p-1 ml-auto">
        <div className="relative w-28 h-28 lg:w-32 lg:h-32 rounded-lg overflow-hidden bg-muted flex-shrink-0">
          {(product.image_url || fallbackImageUrl) ? (
            <img
              src={product.image_url || fallbackImageUrl!}
              alt={product.name}
              className="w-full h-full object-cover"
              loading={index < 6 ? "eager" : "lazy"}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-2xl">
              🍽️
            </div>
          )}
          
          {/* Out of Stock Badge */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
              <span className="text-[10px] font-bold text-destructive">ESGOTADO</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// Grid Card Component - Marketplace Style with discount badges
const GridProductCard = memo(function GridProductCard({
  product,
  index,
  onClick,
  isFavorite,
  onToggleFavorite,
  showFavorites,
}: {
  product: Product;
  index: number;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  showFavorites: boolean;
}) {
  const hasPromo = product.promotional_price !== null && product.promotional_price < product.price;
  const displayPrice = hasPromo ? product.promotional_price! : product.price;
  const isVirtual = product.isVirtualProduct;
  
  // Calculate discount percentage
  const discountPercent = hasPromo 
    ? Math.round(((product.price - product.promotional_price!) / product.price) * 100)
    : 0;
  
  const hasStockControl = product.has_stock_control || product.id.startsWith('inv-');
  const isOutOfStock = hasStockControl && 
    product.stock_quantity !== null && 
    product.stock_quantity !== undefined &&
    product.stock_quantity <= 0;

  return (
    <div
      className={`
        flex flex-col cursor-pointer rounded-2xl overflow-hidden 
        bg-card shadow-[0_2px_12px_-2px_rgba(0,0,0,0.1)] transition-all duration-200
        ${isOutOfStock ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.98]'}
      `}
      onClick={() => !isOutOfStock && onClick()}
    >
      {/* Image - aspect 4:3 marketplace style */}
      <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden group">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading={index < 8 ? "eager" : "lazy"}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <span className="text-4xl text-muted-foreground">🍽️</span>
          </div>
        )}
        
        {/* Discount Badge - Pink/Red overlay style */}
        {hasPromo && discountPercent > 0 && (
          <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md">
            -{discountPercent}%
          </div>
        )}
        
        {/* Favorite Button - Top Right */}
        {showFavorites && !isVirtual && (
          <div 
            onClick={(e) => e.stopPropagation()} 
            className="absolute top-2 right-2"
          >
            <FavoriteButton
              isFavorite={isFavorite}
              onToggle={onToggleFavorite}
              size="sm"
            />
          </div>
        )}
        
        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
            <span className="bg-foreground/80 text-background text-[11px] font-semibold px-3 py-1 rounded-full">
              Esgotado
            </span>
          </div>
        )}
      </div>

      {/* Content - Below image */}
      <div className="p-3 flex flex-col gap-1">
        {/* Title - Medium weight */}
        <h3 className="font-semibold text-foreground text-[14px] leading-tight line-clamp-2">
          {product.name}
        </h3>
        
        {/* Description */}
        {product.description && (
          <p className="text-[12px] text-muted-foreground line-clamp-2 leading-snug">
            {product.description}
          </p>
        )}
        
        {/* Price - Marketplace style */}
        <div className="mt-1.5 flex items-center gap-2">
          {hasPromo && (
            <span className="text-muted-foreground/60 line-through text-[12px]">
              {formatCurrency(product.price)}
            </span>
          )}
          <span className={`font-bold text-[14px] ${hasPromo ? 'text-success' : 'text-foreground'}`}>
            {formatCurrency(displayPrice)}
          </span>
        </div>
      </div>
    </div>
  );
});

function ProductGrid({ 
  products, 
  onProductClick, 
  updatedProductIds,
  storeId,
  showFavorites = true,
  filterFavoritesOnly = false,
  displayMode = "list",
  fallbackImageUrl,
}: ProductGridProps) {
  const { isFavorite, toggleFavorite } = useFavorites(storeId);

  // Filter products if showing favorites only
  const displayProducts = useMemo(() => {
    if (!filterFavoritesOnly) return products;
    return products.filter(p => isFavorite(p.id));
  }, [products, filterFavoritesOnly, isFavorite]);

  if (displayProducts.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground p-4">
        <div className="text-4xl mb-3">{filterFavoritesOnly ? "💔" : "😔"}</div>
        <p className="font-medium text-foreground">
          {filterFavoritesOnly ? "Nenhum favorito ainda" : "Nada encontrado"}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {filterFavoritesOnly ? "Toque no ❤️ para adicionar favoritos" : "Tente outra busca"}
        </p>
      </div>
    );
  }

  // Grid Mode - Base44: 2 cols mobile, 3 cols desktop
  if (displayMode === "cards") {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 pb-4">
        {displayProducts.map((product, index) => (
          <GridProductCard
            key={product.id}
            product={product}
            index={index}
            onClick={() => onProductClick(product)}
            isFavorite={isFavorite(product.id)}
            onToggleFavorite={() => toggleFavorite(product.id)}
            showFavorites={showFavorites}
          />
        ))}
      </div>
    );
  }

  // List Mode (default) - CardapioWeb Style: 2-col desktop, 1-col mobile
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-4 pb-2">
      {displayProducts.map((product, index) => (
        <ListProductCard
          key={product.id}
          product={product}
          index={index}
          onClick={() => onProductClick(product)}
          isFavorite={isFavorite(product.id)}
          onToggleFavorite={() => toggleFavorite(product.id)}
          showFavorites={showFavorites}
          fallbackImageUrl={fallbackImageUrl}
        />
      ))}
    </div>
  );
}

export default memo(ProductGrid);
