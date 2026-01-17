/**
 * 数组操作工具
 */

/**
 * 数组去重
 */
export function unique<T>(array: T[]): T[] {
  return Array.from(new Set(array));
}

/**
 * 数组分组
 */
export function groupBy<T>(array: T[], keyFn: (item: T) => string): Record<string, T[]> {
  return array.reduce((result, item) => {
    const key = keyFn(item);
    if (!result[key]) {
      result[key] = [];
    }
    result[key].push(item);
    return result;
  }, {} as Record<string, T[]>);
}

/**
 * 数组分块
 */
export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 数组打乱
 */
export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * 数组求和
 */
export function sum(array: number[]): number {
  return array.reduce((total, n) => total + n, 0);
}

/**
 * 数组求最大值
 */
export function max(array: number[]): number {
  return Math.max(...array);
}

/**
 * 数组求最小值
 */
export function min(array: number[]): number {
  return Math.min(...array);
}

/**
 * 数组排序（按指定键）
 */
export function sortBy<T>(
  array: T[],
  keyFn: (item: T) => number | string,
  order: 'asc' | 'desc' = 'asc'
): T[] {
  return [...array].sort((a, b) => {
    const aValue = keyFn(a);
    const bValue = keyFn(b);
    if (order === 'asc') {
      return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
    } else {
      return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
    }
  });
}

/**
 * 数组过滤（移除 falsy 值）
 */
export function compact<T>(array: (T | null | undefined | false | 0 | '')[]): T[] {
  return array.filter(Boolean) as T[];
}

/**
 * 数组扁平化（一层）
 */
export function flatten<T>(array: (T | T[])[]): T[] {
  return array.reduce<T[]>((flat, item) => {
    return flat.concat(Array.isArray(item) ? item : [item]);
  }, []);
}

/**
 * 数组差集（a - b）
 */
export function difference<T>(a: T[], b: T[]): T[] {
  return a.filter(item => !b.includes(item));
}

/**
 * 数组交集
 */
export function intersection<T>(a: T[], b: T[]): T[] {
  return a.filter(item => b.includes(item));
}

/**
 * 数组并集
 */
export function union<T>(...arrays: T[][]): T[] {
  return unique(arrays.flat());
}

/**
 * 数组分页
 */
export function paginate<T>(array: T[], page: number, pageSize: number): {
  data: T[];
  totalPages: number;
  currentPage: number;
} {
  const totalPages = Math.ceil(array.length / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const data = array.slice(start, end);

  return { data, totalPages, currentPage: page };
}

/**
 * 数组查找（使用谓词）
 */
export function findIndex<T>(
  array: T[],
  predicate: (item: T, index: number) => boolean
): number {
  return array.findIndex(predicate);
}

/**
 * 数组删除元素
 */
export function remove<T>(array: T[], item: T): T[] {
  const index = array.indexOf(item);
  if (index > -1) {
    const result = [...array];
    result.splice(index, 1);
    return result;
  }
  return array;
}
