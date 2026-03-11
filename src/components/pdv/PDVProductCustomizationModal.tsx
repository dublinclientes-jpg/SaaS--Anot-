/**
 * PDV Product Customization Modal
 * 
 * A fullscreen modal that displays ALL option groups for a product,
 * exactly like ProductCustomizationModal in the storefront.
 * This ensures PDV has the same options as the digital menu.
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ChevronDown, ChevronUp, Plus, Minus, Check, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { formatCurrency } from "@/shared/lib/formatters";
import { cn } from "@/shared/lib/utils";
import type { PDVOptionGroup, PDVOptionItem } from "@/hooks/usePDVProducts";
import { isPromotionActive, getEffectivePrice } from "@/hooks/usePDVProducts";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productDescription?: string | null;
  productImage?: string | null;
  basePrice: number;
  groups: PDVOptionGroup[];
  preselectedItemId?: string | null;
  onConfirm: (selections: SelectedOptions, notes: string) => void;
}

export interface SelectedOptions {
  items: Map<string, number>; // itemId -> quantity
  totalAdditionsPrice: number;
}

export default function PDVProductCustomizationModal({
  isOpen,
  onClose,
  productName,
  productDescription,
  productImage,
  basePrice,
  groups,
  preselectedItemId,
  onConfirm,
}: Props) {
  const [selections, setSelections] = useState<Map<string, number>>(new Map());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [notes, setNotes] = useState("");

  // Initialize state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelections(new Map());
      setExpandedGroups(new Set(groups.map(g => g.id)));
      setSearchQuery("");
      setNotes("");

      // Handle preselection
      if (preselectedItemId) {
        groups.forEach(group => {
          const item = group.items.find(i => i.id === preselectedItemId);
          if (item) {
            setSelections(new Map([[preselectedItemId, 1]]));
          }
        });
      }
    }
  }, [isOpen, groups, preselectedItemId]);

  // Block body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [isOpen]);

  // Calculate total selections per group
  const getGroupSelectionCount = useCallback((groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return 0;
    return group.items.reduce((sum, item) => sum + (selections.get(item.id) || 0), 0);
  }, [groups, selections]);

  // Calculate additions total
  const additionsTotal = useMemo(() => {
    let total = 0;
    selections.forEach((qty, itemId) => {
      // Skip preselected item (it's the base product)
      if (itemId === preselectedItemId) return;
      
      const item = groups.flatMap(g => g.items).find(i => i.id === itemId);
      if (item && qty > 0) {
        total += getEffectivePrice(item) * qty;
      }
    });
    return total;
  }, [selections, groups, preselectedItemId]);

  const totalPrice = basePrice + additionsTotal;

  // Handle item selection
  const handleItemSelect = useCallback((item: PDVOptionItem, group: PDVOptionGroup) => {
    const currentQty = selections.get(item.id) || 0;
    const isSelected = currentQty > 0;

    if (group.selectionType === "single") {
      setSelections(prev => {
        const next = new Map(prev);
        // Remove other items from this group
        group.items.forEach(i => {
          if (i.id !== item.id) next.delete(i.id);
        });
        // Toggle current item
        if (isSelected) {
          next.delete(item.id);
        } else {
          next.set(item.id, 1);
        }
        return next;
      });
    } else {
      // Multiple selection
      if (isSelected) {
        setSelections(prev => {
          const next = new Map(prev);
          next.delete(item.id);
          return next;
        });
      } else {
        const currentCount = getGroupSelectionCount(group.id);
        if (group.maxSelections && currentCount >= group.maxSelections) {
          toast.error(`Máximo de ${group.maxSelections} seleções`);
          return;
        }
        setSelections(prev => {
          const next = new Map(prev);
          next.set(item.id, 1);
          return next;
        });
      }
    }
  }, [selections, getGroupSelectionCount]);

  // Handle quantity change for multiple selection
  const handleQuantityChange = useCallback((item: PDVOptionItem, group: PDVOptionGroup, delta: number) => {
    const currentQty = selections.get(item.id) || 0;
    const newQty = Math.max(0, currentQty + delta);
    
    if (delta > 0) {
      const currentCount = getGroupSelectionCount(group.id);
      if (group.maxSelections && currentCount >= group.maxSelections) {
        toast.error(`Máximo de ${group.maxSelections} seleções`);
        return;
      }
    }

    setSelections(prev => {
      const next = new Map(prev);
      if (newQty === 0) {
        next.delete(item.id);
      } else {
        next.set(item.id, newQty);
      }
      return next;
    });
  }, [selections, getGroupSelectionCount]);

  // Toggle group expansion
  const toggleGroup = useCallback((groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }, []);

  // Validate group
  const isGroupValid = useCallback((group: PDVOptionGroup): boolean => {
    const count = getGroupSelectionCount(group.id);
    if (group.isRequired && count === 0) return false;
    if (group.minSelections && count < group.minSelections) return false;
    return true;
  }, [getGroupSelectionCount]);

  // Can proceed?
  const canProceed = useMemo(() => {
    return groups.every(isGroupValid);
  }, [groups, isGroupValid]);

  // Handle confirm
  const handleConfirm = useCallback(() => {
    onConfirm(
      { items: selections, totalAdditionsPrice: additionsTotal },
      notes
    );
  }, [selections, additionsTotal, notes, onConfirm]);

  // Filter items by search
  const getFilteredItems = useCallback((group: PDVOptionGroup) => {
    if (!searchQuery.trim()) return group.items;
    return group.items.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, y: "100%" }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed inset-0 z-50 bg-background flex flex-col"
      >
        {/* Header */}
        <header className="flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 border-b border-border bg-background sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 text-foreground" />
            </button>
            <span className="text-sm sm:text-base font-semibold text-foreground">Personalizar Produto</span>
          </div>
        </header>

        {/* Content */}
        <ScrollArea className="flex-1">
          <div className="px-3 sm:px-4 py-3 sm:py-4 max-w-2xl mx-auto">
            {/* Product info */}
            <div className="flex gap-3 sm:gap-4 mb-4 sm:mb-6">
              {productImage ? (
                <img
                  src={productImage}
                  alt={productName}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl sm:text-3xl">🍽️</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h1 className="text-base sm:text-lg font-semibold text-foreground leading-tight">{productName}</h1>
                {productDescription && (
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 line-clamp-2">{productDescription}</p>
                )}
                <p className="text-primary font-bold mt-1 text-sm sm:text-base">{formatCurrency(basePrice)}</p>
              </div>
            </div>

            {/* Search */}
            {groups.some(g => g.items.length > 5) && (
              <div className="relative mb-3 sm:mb-4">
                <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar opções..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm"
                />
              </div>
            )}

            {/* Option Groups */}
            <div className="space-y-3 sm:space-y-4">
              {groups.map(group => {
                const isExpanded = expandedGroups.has(group.id);
                const selectionCount = getGroupSelectionCount(group.id);
                const isValid = isGroupValid(group);
                const filteredItems = getFilteredItems(group);

                return (
                  <div key={group.id} className="border border-border rounded-lg sm:rounded-xl overflow-hidden">
                    {/* Group Header */}
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className={cn(
                        "w-full flex items-center justify-between p-2.5 sm:p-3 text-left transition-colors",
                        isExpanded ? "bg-muted/50" : "hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="font-medium text-xs sm:text-sm">{group.name}</span>
                        {group.isRequired && (
                          <Badge variant={isValid ? "secondary" : "destructive"} className="text-[9px] sm:text-[10px] px-1 sm:px-1.5">
                            Obrigatório
                          </Badge>
                        )}
                        {selectionCount > 0 && (
                          <Badge variant="default" className="text-[9px] sm:text-[10px] px-1 sm:px-1.5">
                            {selectionCount} {group.maxSelections ? `/ ${group.maxSelections}` : ""}
                          </Badge>
                        )}
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </button>

                    {/* Group Items */}
                    {isExpanded && (
                      <div className="divide-y divide-border">
                        {filteredItems.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            Nenhuma opção encontrada
                          </div>
                        ) : (
                          filteredItems.map(item => {
                            const qty = selections.get(item.id) || 0;
                            const isSelected = qty > 0;
                            const effectivePrice = getEffectivePrice(item);
                            const hasPromo = isPromotionActive(item);
                            const isPreselected = item.id === preselectedItemId;

                            return (
                              <div
                                key={item.id}
                                onClick={() => group.selectionType === "single" && !isPreselected && handleItemSelect(item, group)}
                                className={cn(
                                  "flex items-center gap-3 p-3 transition-colors",
                                  isSelected && "bg-primary/5",
                                  group.selectionType === "single" && !isPreselected && "cursor-pointer hover:bg-muted/30",
                                  isPreselected && "opacity-50"
                                )}
                              >
                                {/* Image or checkbox */}
                                {group.showItemImages && item.imageUrl ? (
                                  <div className="relative">
                                    <img
                                      src={item.imageUrl}
                                      alt={item.name}
                                      className="w-12 h-12 rounded-lg object-cover"
                                    />
                                    {isSelected && (
                                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                                        <Check className="w-3 h-3 text-primary-foreground" />
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div
                                    className={cn(
                                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                                      isSelected
                                        ? "border-primary bg-primary"
                                        : "border-muted-foreground/30"
                                    )}
                                  >
                                    {isSelected && <Check className="w-3 h-3 text-primary-foreground" />}
                                  </div>
                                )}

                                {/* Item info */}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium">{item.name}</p>
                                  {item.description && (
                                    <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                                  )}
                                </div>

                                {/* Price and quantity */}
                                <div className="flex items-center gap-2">
                                  {effectivePrice > 0 && (
                                    <div className="text-right">
                                      {hasPromo && (
                                        <span className="text-[10px] text-muted-foreground line-through block">
                                          +{formatCurrency(item.price)}
                                        </span>
                                      )}
                                      <span className="text-sm font-medium text-primary">
                                        +{formatCurrency(effectivePrice)}
                                      </span>
                                    </div>
                                  )}

                                  {group.selectionType === "multiple" && !isPreselected && (
                                    <div className="flex items-center gap-1 ml-2" onClick={e => e.stopPropagation()}>
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => handleQuantityChange(item, group, -1)}
                                        disabled={qty === 0}
                                      >
                                        <Minus className="w-3 h-3" />
                                      </Button>
                                      <span className="w-6 text-center text-sm font-medium">{qty}</span>
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => handleQuantityChange(item, group, 1)}
                                      >
                                        <Plus className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Notes */}
              <div className="border border-border rounded-xl p-3">
                <label className="text-sm font-medium block mb-2">Observações</label>
                <Textarea
                  placeholder="Ex: Sem cebola, bem passado..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="resize-none"
                  rows={2}
                />
              </div>
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-border p-3 sm:p-4 bg-background">
          <div className="max-w-2xl mx-auto">
            {/* Price summary */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-x-2 text-xs sm:text-sm">
                <span className="text-muted-foreground">Produto:</span>
                <span>{formatCurrency(basePrice)}</span>
                {additionsTotal > 0 && (
                  <>
                    <span className="text-muted-foreground">+ Adicionais:</span>
                    <span>{formatCurrency(additionsTotal)}</span>
                  </>
                )}
              </div>
              <div className="text-left sm:text-right">
                <span className="text-base sm:text-lg font-bold text-primary">{formatCurrency(totalPrice)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 sm:gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1 h-10 sm:h-11 text-sm">
                Cancelar
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={!canProceed}
                className="flex-1 gap-1.5 sm:gap-2 h-10 sm:h-11 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden xs:inline">Adicionar ao Pedido</span>
                <span className="xs:hidden">Adicionar</span>
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
