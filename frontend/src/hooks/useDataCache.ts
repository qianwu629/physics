/**
 * useDataCache - 数据缓存 Hook
 *
 * 提供前端数据缓存功能:
 * - 内存缓存（快速访问）
 * - localStorage 持久化
 * - TTL（过期时间）
 * - LRU 淘汰策略
 * - 缓存统计
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 缓存项
 */
export interface CacheItem<T> {
  /** 缓存数据 */
  data: T;
  /** 创建时间 */
  createdAt: number;
  /** 过期时间（0 表示永不过期） */
  expiresAt: number;
  /** 访问次数 */
  accessCount: number;
  /** 最后访问时间 */
  lastAccess: number;
}

/**
 * 缓存配置
 */
export interface CacheConfig {
  /** 最大缓存数量（LRU） */
  maxSize?: number;
  /** 默认过期时间（毫秒，0 表示永不过期） */
  defaultTTL?: number;
  /** 是否持久化到 localStorage */
  persist?: boolean;
  /** localStorage key 前缀 */
  storagePrefix?: string;
}

/**
 * 缓存统计
 */
export interface CacheStats {
  /** 缓存项数量 */
  size: number;
  /** 最大缓存数量 */
  maxSize: number;
  /** 缓存命中率 */
  hitRate: number;
  /** 缓存命中次数 */
  hits: number;
  /** 缓存未命中次数 */
  misses: number;
  /** 缓存大小（字节，估算） */
  memoryUsage: number;
}

/**
 * 缓存操作选项
 */
export interface CacheOptions {
  /** 过期时间（毫秒） */
  ttl?: number;
  /** 是否跳过缓存（强制刷新） */
  skipCache?: boolean;
}

// ============================================================================
// DataCache - 数据缓存类
// ============================================================================

/**
 * DataCache - 数据缓存管理类
 *
 * @example
 * ```ts
 * const cache = new DataCache<string>({ maxSize: 100, defaultTTL: 60000 });
 *
 * // 设置缓存
 * cache.set('key1', 'value1', { ttl: 30000 });
 *
 * // 获取缓存
 * const value = cache.get('key1');
 *
 * // 删除缓存
 * cache.delete('key1');
 *
 * // 清空缓存
 * cache.clear();
 *
 * // 获取统计
 * const stats = cache.getStats();
 * ```
 */
export class DataCache<T = any> {
  private cache: Map<string, CacheItem<T>> = new Map();
  private config: Required<CacheConfig>;
  private hits = 0;
  private misses = 0;

  constructor(config: CacheConfig = {}) {
    this.config = {
      maxSize: config.maxSize ?? 100,
      defaultTTL: config.defaultTTL ?? 0,
      persist: config.persist ?? false,
      storagePrefix: config.storagePrefix ?? 'cache_',
    };

    // 从 localStorage 加载缓存
    if (this.config.persist) {
      this.loadFromStorage();
    }
  }

  /**
   * 设置缓存
   */
  set(key: string, data: T, options: CacheOptions = {}): void {
    const now = Date.now();
    const ttl = options.ttl ?? this.config.defaultTTL;

    const item: CacheItem<T> = {
      data,
      createdAt: now,
      expiresAt: ttl > 0 ? now + ttl : 0,
      accessCount: 0,
      lastAccess: now,
    };

    // 检查缓存大小
    if (this.cache.size >= this.config.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }

    this.cache.set(key, item);

    // 持久化到 localStorage
    if (this.config.persist) {
      this.saveToStorage();
    }
  }

  /**
   * 获取缓存
   */
  get(key: string): T | null {
    const item = this.cache.get(key);

    if (!item) {
      this.misses++;
      return null;
    }

    // 检查是否过期
    if (item.expiresAt > 0 && Date.now() > item.expiresAt) {
      this.cache.delete(key);
      this.misses++;
      if (this.config.persist) {
        this.saveToStorage();
      }
      return null;
    }

    // 更新访问记录
    item.accessCount++;
    item.lastAccess = Date.now();
    this.hits++;

    return item.data;
  }

  /**
   * 检查缓存是否存在且未过期
   */
  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;

    // 检查是否过期
    if (item.expiresAt > 0 && Date.now() > item.expiresAt) {
      this.cache.delete(key);
      if (this.config.persist) {
        this.saveToStorage();
      }
      return false;
    }

    return true;
  }

  /**
   * 删除缓存
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted && this.config.persist) {
      this.saveToStorage();
    }
    return deleted;
  }

  /**
   * 清空缓存
   */
  clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    if (this.config.persist) {
      this.clearStorage();
    }
  }

  /**
   * 淘汰最久未使用的缓存项（LRU）
   */
  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, item] of this.cache.entries()) {
      if (item.lastAccess < oldestTime) {
        oldestTime = item.lastAccess;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * 清理过期缓存
   */
  cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, item] of this.cache.entries()) {
      if (item.expiresAt > 0 && now > item.expiresAt) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      this.cache.delete(key);
    }

    if (keysToDelete.length > 0 && this.config.persist) {
      this.saveToStorage();
    }
  }

  /**
   * 获取缓存统计
   */
  getStats(): CacheStats {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? this.hits / total : 0;

    // 估算内存使用（粗略计算）
    let memoryUsage = 0;
    for (const [key, item] of this.cache.entries()) {
      memoryUsage += key.length * 2; // 字符串约 2 字节/字符
      memoryUsage += JSON.stringify(item.data).length * 2;
    }

    return {
      size: this.cache.size,
      maxSize: this.config.maxSize,
      hitRate,
      hits: this.hits,
      misses: this.misses,
      memoryUsage,
    };
  }

  /**
   * 重置统计
   */
  resetStats(): void {
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * 获取所有缓存键
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * 获取缓存大小
   */
  get size(): number {
    return this.cache.size;
  }

  /**
   * 持久化到 localStorage
   */
  private saveToStorage(): void {
    if (!this.config.persist) return;

    try {
      const data = Array.from(this.cache.entries());
      localStorage.setItem(this.config.storagePrefix + 'data', JSON.stringify(data));
      localStorage.setItem(this.config.storagePrefix + 'stats', JSON.stringify({
        hits: this.hits,
        misses: this.misses,
      }));
    } catch (error) {
      console.error('保存缓存失败:', error);
    }
  }

  /**
   * 从 localStorage 加载
   */
  private loadFromStorage(): void {
    if (!this.config.persist) return;

    try {
      const data = localStorage.getItem(this.config.storagePrefix + 'data');
      const stats = localStorage.getItem(this.config.storagePrefix + 'stats');

      if (data) {
        const entries = JSON.parse(data) as [string, CacheItem<T>][];
        this.cache = new Map(entries);
      }

      if (stats) {
        const { hits, misses } = JSON.parse(stats);
        this.hits = hits;
        this.misses = misses;
      }
    } catch (error) {
      console.error('加载缓存失败:', error);
    }
  }

  /**
   * 清除 localStorage
   */
  private clearStorage(): void {
    if (!this.config.persist) return;

    try {
      localStorage.removeItem(this.config.storagePrefix + 'data');
      localStorage.removeItem(this.config.storagePrefix + 'stats');
    } catch (error) {
      console.error('清除缓存失败:', error);
    }
  }
}

// ============================================================================
// useDataCache Hook
// ============================================================================

/**
 * useDataCache Hook 返回值
 */
export interface UseDataCacheReturn<T> {
  /** 获取缓存数据 */
  get: (key: string) => T | null;
  /** 设置缓存数据 */
  set: (key: string, data: T, options?: CacheOptions) => void;
  /** 删除缓存 */
  remove: (key: string) => void;
  /** 清空缓存 */
  clear: () => void;
  /** 检查缓存是否存在 */
  has: (key: string) => boolean;
  /** 获取缓存统计 */
  getStats: () => CacheStats;
  /** 缓存统计 */
  stats: CacheStats;
}

/**
 * useDataCache - 数据缓存 Hook
 *
 * @param config 缓存配置
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { get, set, stats } = useDataCache<UserData>({
 *     maxSize: 50,
 *     defaultTTL: 60000, // 1 分钟
 *     persist: true,
 *   });
 *
 *   const loadUser = async (id: string) => {
 *     // 先检查缓存
 *     let user = get(`user_${id}`);
 *     if (!user) {
 *       // 缓存未命中，从 API 加载
 *       user = await fetchUser(id);
 *       set(`user_${id}`, user);
 *     }
 *     return user;
 *   };
 *
 *   return (
 *     <div>
 *       <p>缓存命中率: {(stats.hitRate * 100).toFixed(1)}%</p>
 *       <p>缓存大小: {stats.size} / {stats.maxSize}</p>
 *     </div>
 *   );
 * }
 * ```
 */
export function useDataCache<T = any>(config: CacheConfig = {}): UseDataCacheReturn<T> {
  const cacheRef = useRef<DataCache<T>>(new DataCache<T>(config));
  const [stats, setStats] = useState<CacheStats>(cacheRef.current.getStats());

  // 更新统计
  const updateStats = useCallback(() => {
    setStats(cacheRef.current.getStats());
  }, []);

  // 获取缓存
  const get = useCallback((key: string): T | null => {
    const value = cacheRef.current.get(key);
    updateStats();
    return value;
  }, [updateStats]);

  // 设置缓存
  const set = useCallback((key: string, data: T, options?: CacheOptions) => {
    cacheRef.current.set(key, data, options);
    updateStats();
  }, [updateStats]);

  // 删除缓存
  const remove = useCallback((key: string) => {
    cacheRef.current.delete(key);
    updateStats();
  }, [updateStats]);

  // 清空缓存
  const clear = useCallback(() => {
    cacheRef.current.clear();
    updateStats();
  }, [updateStats]);

  // 检查缓存是否存在
  const has = useCallback((key: string): boolean => {
    return cacheRef.current.has(key);
  }, []);

  // 获取统计
  const getStats = useCallback((): CacheStats => {
    return cacheRef.current.getStats();
  }, []);

  // 定期清理过期缓存
  useEffect(() => {
    const interval = setInterval(() => {
      cacheRef.current.cleanup();
      updateStats();
    }, 60000); // 每分钟清理一次

    return () => clearInterval(interval);
  }, [updateStats]);

  return {
    get,
    set,
    remove,
    clear,
    has,
    getStats,
    stats,
  };
}

// ============================================================================
// useCachedFetch Hook - 带缓存的 fetch
// ============================================================================

/**
 * useCachedFetch Hook 返回值
 */
export interface UseCachedFetchReturn<T> {
  /** 数据 */
  data: T | null;
  /** 是否正在加载 */
  isLoading: boolean;
  /** 错误 */
  error: Error | null;
  /** 重新获取 */
  refetch: () => Promise<void>;
  /** 清除缓存 */
  clearCache: () => void;
}

/**
 * useCachedFetch - 带缓存的 fetch Hook
 *
 * @param key 缓存键
 * @param fetchFn 数据获取函数
 * @param options 缓存选项
 *
 * @example
 * ```tsx
 * const { data, isLoading, error, refetch } = useCachedFetch(
 *   'user_123',
 *   () => fetch('/api/users/123').then(r => r.json()),
 *   { ttl: 60000 } // 缓存 1 分钟
 * );
 * ```
 */
export function useCachedFetch<T>(
  key: string,
  fetchFn: () => Promise<T>,
  options: CacheOptions = {}
): UseCachedFetchReturn<T> {
  const { get, set, remove } = useDataCache<T>();
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    // 如果不跳过缓存，先检查缓存
    if (!options.skipCache) {
      const cached = get(key);
      if (cached) {
        setData(cached);
        setError(null);
        return;
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchFn();
      set(key, result, options);
      setData(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
    } finally {
      setIsLoading(false);
    }
  }, [key, fetchFn, options, get, set]);

  const refetch = useCallback(async () => {
    remove(key);
    await fetchData();
  }, [key, remove, fetchData]);

  const clearCache = useCallback(() => {
    remove(key);
    setData(null);
  }, [key, remove]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, isLoading, error, refetch, clearCache };
}
