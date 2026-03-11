import { useState, useCallback, useMemo } from "react";

export interface PaginationState {
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface UsePaginationReturn {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  from: number;
  to: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setTotalCount: (count: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  canNextPage: boolean;
  canPrevPage: boolean;
  resetPage: () => void;
}

export function usePagination(initialPageSize = 25): UsePaginationReturn {
  const [page, setPageRaw] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(initialPageSize);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / pageSize)),
    [totalCount, pageSize]
  );

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const setPage = useCallback((p: number) => {
    setPageRaw(Math.max(1, p));
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeRaw(size);
    setPageRaw(1);
  }, []);

  const nextPage = useCallback(() => {
    setPageRaw(prev => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const prevPage = useCallback(() => {
    setPageRaw(prev => Math.max(prev - 1, 1));
  }, []);

  const resetPage = useCallback(() => setPageRaw(1), []);

  return {
    page,
    pageSize,
    totalCount,
    totalPages,
    from,
    to,
    setPage,
    setPageSize,
    setTotalCount,
    nextPage,
    prevPage,
    canNextPage: page < totalPages,
    canPrevPage: page > 1,
    resetPage,
  };
}
