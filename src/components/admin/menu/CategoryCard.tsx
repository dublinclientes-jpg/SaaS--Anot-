/**
 * CategoryCard - Compact, professional category display
 * Uses a simple 6-dot drag handle icon for all categories
 */

import { useNavigate } from "react-router-dom";
import { 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Trash2, 
  MoreVertical,
  Plus,
  Settings,
  Pencil,
} from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";
import { 
  Category, 
  CATEGORY_TYPE_CONFIG,
  TEMPLATE_CONFIG,
  Product, 
  PizzaSize, 
  PizzaFlavor, 
  StandardSize, 
  OptionGroup, 
  BeverageType 
} from "./types";

interface CategoryCardProps {
  category: Category;
  isExpanded: boolean;
  isLoading: boolean;
  products?: Product[];
  pizzaSizes?: PizzaSize[];
  pizzaFlavors?: PizzaFlavor[];
  standardSizes?: StandardSize[];
  optionGroups?: OptionGroup[];
  beverageTypes?: BeverageType[];
  itemCount?: number;
  onToggleExpand: () => void;
  onToggleActive: (isActive: boolean) => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddItem: () => void;
  onDeleteFlavor?: (flavorId: string) => void;
  onDeleteSize?: (sizeId: string) => void;
  onDeleteOptionGroup?: (groupId: string) => void;
  onDeleteBeverageType?: (typeId: string) => void;
  onDeleteProduct?: (productId: string) => void;
}

export function CategoryCard({
  category,
  isExpanded,
  isLoading,
  products = [],
  pizzaSizes = [],
  pizzaFlavors = [],
  standardSizes = [],
  optionGroups = [],
  beverageTypes = [],
  itemCount: externalItemCount,
  onToggleExpand,
  onToggleActive,
  onEdit,
  onDuplicate,
  onDelete,
  onAddItem,
  onDeleteFlavor,
  onDeleteSize,
  onDeleteOptionGroup,
  onDeleteBeverageType,
  onDeleteProduct,
}: CategoryCardProps) {
  const navigate = useNavigate();
  
  // Determine the badge to show: use template if available, otherwise fallback to category_type
  const getTemplateBadge = () => {
    // For pizza category, always show "Pizzaria"
    if (category.category_type === "pizza") {
      return TEMPLATE_CONFIG.pizza;
    }
    
    // If template is set, use it
    if (category.template && TEMPLATE_CONFIG[category.template]) {
      return TEMPLATE_CONFIG[category.template];
    }
    
    // Fallback to category_type based config
    if (category.category_type === "beverages") {
      return TEMPLATE_CONFIG.bebidas;
    }
    
    if (category.category_type === "standard") {
      return TEMPLATE_CONFIG.personalizado;
    }
    
    // Default fallback
    return TEMPLATE_CONFIG.padrao;
  };
  
  const templateBadge = getTemplateBadge();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  // Count items based on category type - use external count if available
  const getItemCount = () => {
    if (externalItemCount !== undefined) return externalItemCount;
    
    switch (category.category_type) {
      case "pizza":
        return pizzaFlavors.length;
      case "standard":
        // Standard uses sizes or option groups
        return standardSizes.length > 0 ? standardSizes.length : optionGroups.length;
      case "beverages":
        return beverageTypes.length;
      default:
        return products.length;
    }
  };

  // For pizza, count sizes (shown in expanded), for others keep existing logic
  const getDisplayCount = () => {
    if (category.category_type === "pizza") return pizzaSizes.length;
    return getItemCount();
  };

  const itemCount = getDisplayCount();
  const itemLabel = category.category_type === "pizza" 
    ? "tamanhos" 
    : category.category_type === "beverages"
    ? "tipos"
    : category.category_type === "standard"
    ? "tamanhos"
    : "produtos";

  // Get display mode icon
  const displayModeLabel = category.display_mode === "list" 
    ? "Lista" 
    : category.display_mode === "grid" 
    ? "Grade" 
    : "Cards";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "border rounded-lg overflow-hidden transition-all bg-card group",
        !category.is_active && "opacity-50",
        isDragging && "opacity-50 shadow-lg z-50 ring-2 ring-primary"
      )}
    >
      {/* Compact Header */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {/* Drag Handle - 6 dots icon */}
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing touch-none p-0.5"
        >
          <div className="grid grid-cols-2 gap-0.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-current" />
            ))}
          </div>
        </button>

        {/* Name & Info */}
        <button
          onClick={onToggleExpand}
          className="flex-1 min-w-0 text-left flex items-center gap-2"
        >
          <h3 className="font-medium text-sm truncate">{category.name}</h3>
          <Badge 
            variant="secondary" 
            className={cn("text-[10px] px-1.5 py-0 h-5 shrink-0 font-medium", templateBadge.color)}
          >
            {templateBadge.label}
          </Badge>
          <span className="text-xs text-muted-foreground shrink-0">
            {itemCount} {itemLabel}
          </span>
        </button>

        {/* Display Mode Badge */}
        <Badge variant="outline" className="text-[10px] hidden sm:inline-flex">
          {displayModeLabel}
        </Badge>

        {/* Active Toggle */}
        <Switch
          checked={category.is_active}
          onCheckedChange={onToggleActive}
          className="shrink-0 scale-90"
        />

        {/* Expand Button */}
        <button
          onClick={onToggleExpand}
          className={cn(
            "p-1 hover:bg-muted rounded transition-colors",
            isExpanded && "bg-muted"
          )}
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {/* Actions Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 hover:bg-muted rounded transition-colors">
              <MoreVertical className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onEdit}>
              <Settings className="w-4 h-4 mr-2" />
              Configurar categoria
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onAddItem}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar item
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDuplicate}>
              <Copy className="w-4 h-4 mr-2" />
              Duplicar categoria
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="w-4 h-4 mr-2" />
              Excluir categoria
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {/* Pizza: Show SIZES (not flavors) */}
              {category.category_type === "pizza" && pizzaSizes.map((size) => (
                <ItemRow
                  key={size.id}
                  image={size.image_url}
                  name={size.name}
                  subtitle={`${size.slices} fatias · ${size.max_flavors} sabor${size.max_flavors > 1 ? "es" : ""}`}
                  isActive={size.is_active}
                  price={size.base_price}
                  onEdit={() => navigate(`/dashboard/category/edit?edit=${category.id}`)}
                  onDelete={() => onDeleteSize?.(size.id)}
                />
              ))}

              {/* Pizza: "Ver sabores" button */}
              {category.category_type === "pizza" && (
                <button
                  onClick={() => navigate(`/dashboard/pizza-flavors?categoryId=${category.id}`)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-primary hover:bg-primary/5 transition-colors"
                >
                  <span className="text-sm font-medium flex items-center gap-2">
                    🍕 Ver sabores
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">
                      {pizzaFlavors.length}
                    </Badge>
                    <ChevronDown className="w-4 h-4 -rotate-90" />
                  </div>
                </button>
              )}

              {/* Standard Sizes */}
              {category.category_type === "standard" && standardSizes.map((size) => (
                <ItemRow
                  key={size.id}
                  name={size.name}
                  subtitle={size.description || undefined}
                  isActive={size.is_active}
                  price={size.base_price}
                  onEdit={() => navigate(`/dashboard/category/edit?edit=${category.id}`)}
                  onDelete={() => onDeleteSize?.(size.id)}
                />
              ))}

              {/* Option Groups (if no sizes) */}
              {category.category_type === "standard" && standardSizes.length === 0 && optionGroups.map((group) => (
                <ItemRow
                  key={group.id}
                  name={group.name}
                  subtitle={group.is_required ? "Obrigatório" : "Opcional"}
                  onEdit={() => navigate(`/dashboard/category/edit?edit=${category.id}`)}
                  onDelete={() => onDeleteOptionGroup?.(group.id)}
                />
              ))}

              {/* Beverage Types */}
              {category.category_type === "beverages" && beverageTypes.map((type) => (
                <ItemRow
                  key={type.id}
                  image={type.image_url}
                  name={type.name}
                  hasArrow
                  onEdit={() => navigate(`/dashboard/beverages?categoryId=${category.id}&typeId=${type.id}`)}
                  onDelete={() => onDeleteBeverageType?.(type.id)}
                />
              ))}

              {/* Beverages: "Ver bebidas" button */}
              {category.category_type === "beverages" && (
                <button
                  onClick={() => navigate(`/dashboard/beverages?categoryId=${category.id}`)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-primary hover:bg-primary/5 transition-colors"
                >
                  <span className="text-sm font-medium flex items-center gap-2">
                    🥤 Ver bebidas
                  </span>
                  <ChevronDown className="w-4 h-4 -rotate-90" />
                </button>
              )}

              {/* Default Products */}
              {category.category_type === "padrao" && products.map((product) => (
                <ItemRow
                  key={product.id}
                  image={product.image_url}
                  name={product.name}
                  subtitle={product.description || undefined}
                  isActive={product.is_available}
                  price={product.price}
                  promotionalPrice={product.promotional_price}
                  onEdit={() => navigate(`/dashboard/menu-bulk?productId=${product.id}`)}
                  onDelete={() => onDeleteProduct?.(product.id)}
                />
              ))}

              {/* Add Item Button */}
              <button
                onClick={onAddItem}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-primary hover:bg-primary/5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">Adicionar {itemLabel.slice(0, -1)}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Compact item row component with edit/delete options
interface ItemRowProps {
  image?: string | null;
  name: string;
  subtitle?: string;
  isActive?: boolean;
  badge?: string;
  price?: number;
  promotionalPrice?: number | null;
  hasArrow?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

function ItemRow({ 
  image, 
  name, 
  subtitle, 
  isActive = true, 
  badge, 
  price, 
  promotionalPrice,
  hasArrow,
  onEdit,
  onDelete,
}: ItemRowProps) {
  return (
    <div
      className={cn(
        "w-full flex items-center gap-3 px-4 py-2 hover:bg-muted/50 transition-colors text-left group",
        !isActive && "opacity-50"
      )}
    >
      {/* Image placeholder */}
      {image ? (
        <img
          src={image}
          alt={name}
          className="w-9 h-9 rounded-lg object-cover shrink-0"
        />
      ) : (
        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
          <div className="grid grid-cols-2 gap-0.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/20" />
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{name}</p>
        {subtitle && (
          <p className="text-xs text-muted-foreground capitalize truncate">{subtitle}</p>
        )}
      </div>

      {/* Badge */}
      {badge && (
        <Badge variant="secondary" className="text-[10px] shrink-0">
          {badge}
        </Badge>
      )}

      {/* Price */}
      {price !== undefined && (
        <div className="text-right shrink-0">
          {promotionalPrice ? (
            <>
              <p className="text-[10px] text-muted-foreground line-through">
                R$ {price.toFixed(2).replace('.', ',')}
              </p>
              <p className="text-sm font-semibold text-primary">
                R$ {promotionalPrice.toFixed(2).replace('.', ',')}
              </p>
            </>
          ) : (
            <p className="text-sm font-semibold">
              R$ {price.toFixed(2).replace('.', ',')}
            </p>
          )}
        </div>
      )}

      {/* Arrow for navigation */}
      {hasArrow && (
        <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90 shrink-0" />
      )}

      {/* Status indicator */}
      {isActive !== undefined && !hasArrow && (
        <div className={cn(
          "w-2 h-2 rounded-full shrink-0",
          isActive ? "bg-primary" : "bg-muted-foreground"
        )} />
      )}

      {/* Actions dropdown */}
      {(onEdit || onDelete) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button 
              className="p-1 hover:bg-muted rounded opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            {onEdit && (
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="w-4 h-4 mr-2" />
                Editar
              </DropdownMenuItem>
            )}
            {onDelete && (
              <>
                {onEdit && <DropdownMenuSeparator />}
                <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
