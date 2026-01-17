/**
 * 本地存储和数据持久化工具
 */

// ==========================================
// 通用存储接口
// ==========================================

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
  length?: number;
  key?: (index: number) => string | null;
}

// ==========================================
// 类型安全的存储工具
// ==========================================

/**
 * 设置存储项（自动序列化）
 */
export function setStorageItem<T>(key: string, value: T, storage: StorageBackend = localStorage): void {
  try {
    const serialized = JSON.stringify(value);
    storage.setItem(key, serialized);
  } catch (error) {
    console.error(`Failed to set storage item "${key}":`, error);
  }
}

/**
 * 获取存储项（自动反序列化）
 */
export function getStorageItem<T>(key: string, defaultValue: T, storage: StorageBackend = localStorage): T {
  try {
    const item = storage.getItem(key);
    if (item === null) {
      return defaultValue;
    }
    return JSON.parse(item) as T;
  } catch (error) {
    console.error(`Failed to get storage item "${key}":`, error);
    return defaultValue;
  }
}

/**
 * 删除存储项
 */
export function removeStorageItem(key: string, storage: StorageBackend = localStorage): void {
  try {
    storage.removeItem(key);
  } catch (error) {
    console.error(`Failed to remove storage item "${key}":`, error);
  }
}

/**
 * 清空存储
 */
export function clearStorage(storage: StorageBackend = localStorage): void {
  try {
    storage.clear();
  } catch (error) {
    console.error('Failed to clear storage:', error);
  }
}

// ==========================================
// 命名空间存储
// ==========================================

export class NamespacedStorage {
  private prefix: string;
  private storage: StorageBackend;

  constructor(namespace: string, storage: StorageBackend = localStorage) {
    this.prefix = `${namespace}:`;
    this.storage = storage;
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  set<T>(key: string, value: T): void {
    setStorageItem(this.getKey(key), value, this.storage);
  }

  get<T>(key: string, defaultValue: T): T {
    return getStorageItem(this.getKey(key), defaultValue, this.storage);
  }

  remove(key: string): void {
    removeStorageItem(this.getKey(key), this.storage);
  }

  clear(): void {
    // 只清除该命名空间的项
    if (this.storage.length !== undefined && this.storage.key) {
      const keysToRemove: string[] = [];

      for (let i = 0; i < this.storage.length; i++) {
        const fullKey = this.storage.key(i);
        if (fullKey && fullKey.startsWith(this.prefix)) {
          keysToRemove.push(fullKey);
        }
      }

      keysToRemove.forEach((key) => this.storage.removeItem(key));
    }
  }

  list(): string[] {
    if (this.storage.length !== undefined && this.storage.key) {
      const keys: string[] = [];

      for (let i = 0; i < this.storage.length; i++) {
        const fullKey = this.storage.key(i);
        if (fullKey && fullKey.startsWith(this.prefix)) {
          keys.push(fullKey.substring(this.prefix.length));
        }
      }

      return keys;
    }

    return [];
  }
}

// ==========================================
// 会话存储工具
// ==========================================

/**
 * sessionStorage 包装函数
 */
export const session = {
  set: <T>(key: string, value: T) => setStorageItem(key, value, sessionStorage),
  get: <T>(key: string, defaultValue: T) => getStorageItem(key, defaultValue, sessionStorage),
  remove: (key: string) => removeStorageItem(key, sessionStorage),
  clear: () => clearStorage(sessionStorage),
};

// ==========================================
// localStorage 包装函数
// ==========================================

/**
 * localStorage 包装函数
 */
export const local = {
  set: <T>(key: string, value: T) => setStorageItem(key, value, localStorage),
  get: <T>(key: string, defaultValue: T) => getStorageItem(key, defaultValue, localStorage),
  remove: (key: string) => removeStorageItem(key, localStorage),
  clear: () => clearStorage(localStorage),
};

// ==========================================
// 存储事件监听
// ==========================================

export type StorageEventListener = (changes: {
  key: string;
  newValue: unknown;
  oldValue: unknown;
}) => void;

/**
 * 监听存储变化（跨标签页同步）
 */
export function listenStorageChanges(
  callback: StorageEventListener,
  storage: StorageBackend = localStorage,
): () => void {
  const handler = (event: StorageEvent): void => {
    if (event.storageArea === storage) {
      callback({
        key: event.key || '',
        newValue: event.newValue ? JSON.parse(event.newValue) : null,
        oldValue: event.oldValue ? JSON.parse(event.oldValue) : null,
      });
    }
  };

  window.addEventListener('storage', handler);

  return () => {
    window.removeEventListener('storage', handler);
  };
}

// ==========================================
// 过期存储
// ==========================================

interface ExpiringValue<T> {
  value: T;
  expiresAt: number;
}

/**
 * 设置带过期时间的存储项
 */
export function setExpiringItem<T>(
  key: string,
  value: T,
  ttl: number,
  storage: StorageBackend = localStorage,
): void {
  const expiringValue: ExpiringValue<T> = {
    value,
    expiresAt: Date.now() + ttl,
  };
  setStorageItem(key, expiringValue, storage);
}

/**
 * 获取带过期时间的存储项
 */
export function getExpiringItem<T>(
  key: string,
  defaultValue: T,
  storage: StorageBackend = localStorage,
): T {
  const expiringValue = getStorageItem<ExpiringValue<T> | null>(key, null, storage);

  if (expiringValue === null) {
    return defaultValue;
  }

  if (Date.now() > expiringValue.expiresAt) {
    // 已过期，删除并返回默认值
    removeStorageItem(key, storage);
    return defaultValue;
  }

  return expiringValue.value;
}

// ==========================================
// 存储配额管理
// ==========================================

/**
 * 估算存储使用量（字节）
 */
export function getStorageUsage(storage: StorageBackend = localStorage): number {
  if (storage.length === undefined) {
    return 0;
  }

  let total = 0;

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key) {
      const value = storage.getItem(key);
      if (value) {
        total += key.length + value.length;
      }
    }
  }

  return total;
}

/**
 * 估算存储剩余空间（通过尝试写入测试）
 */
export function getStorageAvailable(storage: StorageBackend = localStorage): number {
  const testKey = '__storage_test__';
  let size = 0;
  const data = new Array(1024).join('x');

  try {
    while (true) {
      storage.setItem(testKey + size, data);
      size += data.length;
    }
  } catch (e) {
    // 达到存储限制
  } finally {
    // 清理测试数据
    for (let i = 0; i < size; i += data.length) {
      storage.removeItem(testKey + i);
    }
  }

  return size;
}

// ==========================================
// 离线存储支持
// ==========================================

/**
 * 创建 IndexedDB 数据库
 */
export async function openIndexedDB(
  name: string,
  version: number,
  onUpgrade: (db: IDBDatabase) => void,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      onUpgrade((event.target as IDBOpenDBRequest).result);
    };
  });
}

/**
 * 向 IndexedDB 添加数据
 */
export async function addToIndexedDB<T>(
  db: IDBDatabase,
  storeName: string,
  data: T,
  key?: IDBValidKey,
): Promise<IDBValidKey> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = key ? store.put(data, key) : store.add(data);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * 从 IndexedDB 获取数据
 */
export async function getFromIndexedDB<T>(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey,
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * 从 IndexedDB 删除数据
 */
export async function deleteFromIndexedDB(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(key);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// ==========================================
// 单例实例
// ==========================================

export const appStorage = new NamespacedStorage('physis3');
export const settingsStorage = new NamespacedStorage('physis3:settings');
export const cacheStorage = new NamespacedStorage('physis3:cache');
