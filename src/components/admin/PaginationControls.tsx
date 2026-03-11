import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { UsePaginationReturn } from "@/shared/hooks/usePagination";

interface PaginationControlsProps {
  pagination: UsePaginationReturn;
  showPageSize?: boolean;
  pageSizeOptions?: number[];
}

export function PaginationControls({
  pagination,
  showPageSize = true,
  pageSizeOptions = [10, 25, 50, 100],
}: PaginationControlsProps) {
  const { page, pageSize, totalCount, totalPages, canPrevPage, canNextPage, setPage, setPageSize, prevPage, nextPage } = pagination;

  if (totalCount === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
      <p className="text-[10px] text-muted-foreground order-2 sm:order-1">
        {from}–{to} de {totalCount}
      </p>

      <div className="flex items-center gap-1 order-1 sm:order-2">
        {showPageSize && (
          <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
            <SelectTrigger className="h-7 w-[70px] text-[10px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((size) => (
                <SelectItem key={size} value={String(size)} className="text-xs">
                  {size}/pág
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(1)} disabled={!canPrevPage}>
          <ChevronsLeft className="h-3.5 w-3.5" />
        </Button>
        <Button variant="outline" size="icon" className="h-7 w-7" onClick={prevPage} disabled={!canPrevPage}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>

        <span className="text-xs font-medium px-2 min-w-[60px] text-center">
          {page} / {totalPages}
        </span>

        <Button variant="outline" size="icon" className="h-7 w-7" onClick={nextPage} disabled={!canNextPage}>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(totalPages)} disabled={!canNextPage}>
          <ChevronsRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
