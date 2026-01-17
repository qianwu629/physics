/**
 * usePagination - 分页加载 Hook
 *
 * 提供前端分页功能:
 * - 自动分页加载
 * - 预加载下一页
 * - 无限滚动支持
 * - 分页状态管理
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 分页配置
 */
export interface PaginationConfig {
  /** 每页大小 */
  pageSize?: number;
  /** 是否自动加载下一页（无限滚动） */
  autoLoadNext?: boolean;
  /** 预加载阈值（距离底部多少像素时触发） */
  preloadThreshold?: number;
  /** 初始页码 */
  initialPage?: number;
}

/**
 * 分页状态
 */
export interface PaginationState {
  /** 当前页码（从 1 开始） */
  currentPage: number;
  /** 每页大小 */
  pageSize: number;
  /** 总数据量 */
  totalItems: number;
  /** 总页数 */
  totalPages: number;
  /** 是否有下一页 */
  hasNextPage: boolean;
  /** 是否有上一页 */
  hasPrevPage: boolean;
}

/**
 * 分页数据
 */
export interface PaginatedData<T> {
  /** 数据列表 */
  items: T[];
  /** 当前页 */
  page: number;
  /** 每页大小 */
  pageSize: number;
  /** 总数据量 */
  total: number;
  /** 总页数 */
  totalPages: number;
}

/**
 * 数据获取函数类型
 */
export type FetchDataFn<T> = (page: number, pageSize: number) => Promise<PaginatedData<T>>;

// ============================================================================
// usePagination Hook
// ============================================================================

/**
 * usePagination Hook 返回值
 */
export interface UsePaginationReturn<T> {
  /** 当前页数据 */
  data: T[];
  /** 是否正在加载 */
  isLoading: boolean;
  /** 错误 */
  error: Error | null;
  /** 分页状态 */
  pagination: PaginationState;
  /** 加载指定页 */
  loadPage: (page: number) => Promise<void>;
  /** 加载下一页 */
  loadNextPage: () => Promise<void>;
  /** 加载上一页 */
  loadPrevPage: () => Promise<void>;
  /** 刷新当前页 */
  refresh: () => Promise<void>;
  /** 重置分页 */
  reset: () => void;
  /** 所有已加载数据 */
  allData: T[];
  /** 滚动容器 ref（用于无限滚动） */
  scrollContainerRef: React.RefObject<HTMLDivElement>;
}

/**
 * usePagination - 分页加载 Hook
 *
 * @param fetchDataFn 数据获取函数
 * @param config 分页配置
 *
 * @example
 * ```tsx
 * function UserList() {
 *   const { data, isLoading, loadNextPage, pagination, scrollContainerRef } = usePagination(
 *     async (page, pageSize) => {
 *       const response = await fetch(`/api/users?page=${page}&size=${pageSize}`);
 *       return response.json();
 *     },
 *     { pageSize: 20, autoLoadNext: true }
 *   );
 *
 *   return (
 *     <div ref={scrollContainerRef} style={{ height: '500px', overflow: 'auto' }}>
 *       {data.map(user => (
 *         <div key={user.id}>{user.name}</div>
 *       ))}
 *       {isLoading && <div>加载中...</div>}
 *     </div>
 *   );
 * }
 * ```
 */
export function usePagination<T>(
  fetchDataFn: FetchDataFn<T>,
  config: PaginationConfig = {}
): UsePaginationReturn<T> {
  const {
    pageSize = 20,
    autoLoadNext = false,
    preloadThreshold = 200,
    initialPage = 1,
  } = config;

  const [data, setData] = useState<T[]>([]);
  const [allData, setAllData] = useState<T[]>([]);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [totalPages, setTotalPages] = useState(0);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 计算分页状态
  const pagination: PaginationState = {
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  };

  // 加载指定页
  const loadPage = useCallback(async (page: number) => {
    // 取消之前的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchDataFn(page, pageSize);

      setData(result.items);
      setTotalItems(result.total);
      setTotalPages(result.totalPages);
      setCurrentPage(page);

      // 如果是下一页，追加到所有数据中
      if (page === currentPage + 1) {
        setAllData((prev) => [...prev, ...result.items]);
      } else if (page === 1) {
        setAllData(result.items);
      } else {
        // 跳页，替换所有数据
        setAllData(result.items);
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [fetchDataFn, pageSize, currentPage]);

  // 加载下一页
  const loadNextPage = useCallback(async () => {
    if (!pagination.hasNextPage || isLoading) return;
    await loadPage(currentPage + 1);
  }, [pagination.hasNextPage, isLoading, currentPage, loadPage]);

  // 加载上一页
  const loadPrevPage = useCallback(async () => {
    if (!pagination.hasPrevPage || isLoading) return;
    await loadPage(currentPage - 1);
  }, [pagination.hasPrevPage, isLoading, currentPage, loadPage]);

  // 刷新当前页
  const refresh = useCallback(async () => {
    await loadPage(currentPage);
  }, [currentPage, loadPage]);

  // 重置分页
  const reset = useCallback(() => {
    setData([]);
    setAllData([]);
    setCurrentPage(initialPage);
    setTotalItems(0);
    setTotalPages(0);
    setError(null);
  }, [initialPage]);

  // 初始加载
  useEffect(() => {
    loadPage(initialPage);
  }, [initialPage, loadPage]);

  // 无限滚动支持
  useEffect(() => {
    if (!autoLoadNext || !scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    let rafId: number;

    const handleScroll = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }

      rafId = requestAnimationFrame(() => {
        if (!container || isLoading || !pagination.hasNextPage) return;

        const { scrollTop, scrollHeight, clientHeight } = container;
        const distanceToBottom = scrollHeight - scrollTop - clientHeight;

        if (distanceToBottom <= preloadThreshold) {
          loadNextPage();
        }
      });
    };

    container.addEventListener('scroll', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [autoLoadNext, isLoading, pagination.hasNextPage, loadNextPage, preloadThreshold]);

  return {
    data,
    isLoading,
    error,
    pagination,
    loadPage,
    loadNextPage,
    loadPrevPage,
    refresh,
    reset,
    allData,
    scrollContainerRef,
  };
}

// ============================================================================
// useInfiniteScroll Hook - 简化版无限滚动
// ============================================================================

/**
 * useInfiniteScroll Hook 返回值
 */
export interface UseInfiniteScrollReturn<T> {
  /** 所有已加载数据 */
  items: T[];
  /** 是否正在加载 */
  isLoading: boolean;
  /** 错误 */
  error: Error | null;
  /** 是否还有更多数据 */
  hasMore: boolean;
  /** 加载更多 */
  loadMore: () => Promise<void>;
  /** 刷新 */
  refresh: () => Promise<void>;
  /** 重置 */
  reset: () => void;
  /** 滚动容器 ref */
  scrollContainerRef: React.RefObject<HTMLDivElement>;
}

/**
 * useInfiniteScroll - 简化版无限滚动 Hook
 *
 * @param fetchItemsFn 数据获取函数
 * @param config 配置
 *
 * @example
 * ```tsx
 * function NewsFeed() {
 *   const { items, isLoading, loadMore, scrollContainerRef } = useInfiniteScroll(
 *     async (offset, limit) => {
 *       const response = await fetch(`/api/news?offset=${offset}&limit=${limit}`);
 *       return response.json();
 *     }
 *   );
 *
 *   return (
 *     <div ref={scrollContainerRef} style={{ height: '500px', overflow: 'auto' }}>
 *       {items.map(news => (
 *         <div key={news.id}>{news.title}</div>
 *       ))}
 *       {isLoading && <div>加载中...</div>}
 *     </div>
 *   );
 * }
 * ```
 */
export function useInfiniteScroll<T>(
  fetchItemsFn: (offset: number, limit: number) => Promise<{ items: T[]; hasMore: boolean }>,
  config: { pageSize?: number; preloadThreshold?: number } = {}
): UseInfiniteScrollReturn<T> {
  const { pageSize = 20, preloadThreshold = 200 } = config;

  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 加载数据
  const loadItems = useCallback(async (currentOffset: number) => {
    // 取消之前的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchItemsFn(currentOffset, pageSize);

      if (currentOffset === 0) {
        setItems(result.items);
      } else {
        setItems((prev) => [...prev, ...result.items]);
      }

      setHasMore(result.hasMore);
      setOffset(currentOffset + result.items.length);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [fetchItemsFn, pageSize]);

  // 加载更多
  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    await loadItems(offset);
  }, [isLoading, hasMore, offset, loadItems]);

  // 刷新
  const refresh = useCallback(async () => {
    setOffset(0);
    await loadItems(0);
  }, [loadItems]);

  // 重置
  const reset = useCallback(() => {
    setItems([]);
    setOffset(0);
    setHasMore(true);
    setError(null);
  }, []);

  // 初始加载
  useEffect(() => {
    loadItems(0);
  }, [loadItems]);

  // 无限滚动支持
  useEffect(() => {
    if (!scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    let rafId: number;

    const handleScroll = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }

      rafId = requestAnimationFrame(() => {
        if (!container || isLoading || !hasMore) return;

        const { scrollTop, scrollHeight, clientHeight } = container;
        const distanceToBottom = scrollHeight - scrollTop - clientHeight;

        if (distanceToBottom <= preloadThreshold) {
          loadMore();
        }
      });
    };

    container.addEventListener('scroll', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [isLoading, hasMore, loadMore, preloadThreshold]);

  return {
    items,
    isLoading,
    error,
    hasMore,
    loadMore,
    refresh,
    reset,
    scrollContainerRef,
  };
}
