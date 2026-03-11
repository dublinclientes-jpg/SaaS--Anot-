/**
 * MenuHeader - Professional header with search, filters and actions
 */

import { Search, Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_TYPE_CONFIG } from "./types";

interface MenuHeaderProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filterType: string;
  onFilterChange: (value: string) => void;
  onNewCategory: () => void;
}

export function MenuHeader({
  searchTerm,
  onSearchChange,
  filterType,
  onFilterChange,
  onNewCategory,
}: MenuHeaderProps) {
  return (
    <div className="space-y-3">
      {/* Title Row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Gestor de Cardápio</h1>
          <p className="text-sm text-muted-foreground">
            Organize categorias, produtos e configure seu cardápio
          </p>
        </div>
        <Button onClick={onNewCategory} className="gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nova Categoria</span>
          <span className="sm:hidden">Nova</span>
        </Button>
      </div>

      {/* Search and Filters Row */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar categoria..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        {/* Filter Dropdown */}
        <Select value={filterType} onValueChange={onFilterChange}>
          <SelectTrigger className="w-auto min-w-[140px] h-9">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Filtrar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            <SelectItem value="active">Ativas</SelectItem>
            <SelectItem value="inactive">Inativas</SelectItem>
            <SelectItem value="pizza">
              <span className="flex items-center gap-2">
                {CATEGORY_TYPE_CONFIG.pizza.icon} Pizzarias
              </span>
            </SelectItem>
            <SelectItem value="standard">
              <span className="flex items-center gap-2">
                {CATEGORY_TYPE_CONFIG.standard.icon} Montáveis
              </span>
            </SelectItem>
            <SelectItem value="beverages">
              <span className="flex items-center gap-2">
                {CATEGORY_TYPE_CONFIG.beverages.icon} Bebidas
              </span>
            </SelectItem>
            <SelectItem value="padrao">
              <span className="flex items-center gap-2">
                {CATEGORY_TYPE_CONFIG.padrao.icon} Padrão
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
