/**
 * 数据格式化和转换工具
 */

// ==========================================
// 数字格式化
// ==========================================

/**
 * 格式化数字（千分位分隔符）
 */
export function formatNumber(value: number, locale = 'zh-CN'): string {
  return value.toLocaleString(locale);
}

/**
 * 格式化小数位数
 */
export function formatDecimal(value: number, decimals = 2): string {
  return value.toFixed(decimals);
}

/**
 * 格式化百分比
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * 格式化科学计数法
 */
export function formatScientific(value: number, decimals = 2): string {
  return value.toExponential(decimals);
}

/**
 * 格式化分数
 */
export function formatFraction(value: number, precision = 1000): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const numerator = Math.round(value * precision);
  const denominator = precision;
  const divisor = gcd(numerator, denominator);

  return `${numerator / divisor}/${denominator / divisor}`;
}

/**
 * 格式化单位值
 */
export function formatWithUnit(
  value: number,
  unit: string,
  options: { decimals?: number; locale?: string } = {},
): string {
  const { decimals = 2, locale = 'zh-CN' } = options;
  return `${value.toLocaleString(locale, { maximumFractionDigits: decimals })} ${unit}`;
}

// ==========================================
// 物理单位格式化
// ==========================================

/**
 * 格式化长度（米）
 */
export function formatLength(value: number, unit: 'm' | 'km' | 'cm' | 'mm' = 'm'): string {
  const conversions = {
    m: 1,
    km: 0.001,
    cm: 100,
    mm: 1000,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化质量（千克）
 */
export function formatMass(value: number, unit: 'kg' | 'g' | 'mg' | 't' = 'kg'): string {
  const conversions = {
    kg: 1,
    g: 1000,
    mg: 1000000,
    t: 0.001,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化时间（秒）
 */
export function formatTime(value: number, unit: 's' | 'ms' | 'min' | 'h' = 's'): string {
  const conversions = {
    s: 1,
    ms: 1000,
    min: 1 / 60,
    h: 1 / 3600,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化速度（米/秒）
 */
export function formatVelocity(value: number, unit: 'm/s' | 'km/h' = 'm/s'): string {
  const conversions = {
    'm/s': 1,
    'km/h': 3.6,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化力（牛顿）
 */
export function formatForce(value: number, unit: 'N' | 'kN' | 'mN' = 'N'): string {
  const conversions = {
    N: 1,
    kN: 0.001,
    mN: 1000,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化能量（焦耳）
 */
export function formatEnergy(value: number, unit: 'J' | 'kJ' | 'MJ' = 'J'): string {
  const conversions = {
    J: 1,
    kJ: 0.001,
    MJ: 0.000001,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

/**
 * 格式化功率（瓦特）
 */
export function formatPower(value: number, unit: 'W' | 'kW' | 'MW' = 'W'): string {
  const conversions = {
    W: 1,
    kW: 0.001,
    MW: 0.000001,
  };

  const convertedValue = value * conversions[unit];
  return formatWithUnit(convertedValue, unit);
}

// ==========================================
// 角度格式化
// ==========================================

/**
 * 格式化角度（度分秒）
 */
export function formatAngleDMS(angle: number): string {
  const degrees = Math.floor(angle);
  const minutes = Math.floor((angle - degrees) * 60);
  const seconds = ((angle - degrees) * 60 - minutes) * 60;

  return `${degrees}° ${minutes}' ${seconds.toFixed(1)}"`;
}

/**
 * 弧度转度
 */
export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * 度转弧度
 */
export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

// ==========================================
// 文件大小格式化
// ==========================================

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 2)} ${units[unitIndex]}`;
}

// ==========================================
// 数据格式化
// ==========================================

/**
 * 格式化 JSON
 */
export function formatJSON(data: unknown, indent = 2): string {
  return JSON.stringify(data, null, indent);
}

/**
 * 压缩 JSON
 */
export function minifyJSON(data: unknown): string {
  return JSON.stringify(data);
}

/**
 * 解析 JSON（带错误处理）
 */
export function safeJSONParse<T>(text: string, defaultValue: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return defaultValue;
  }
}

// ==========================================
// 数组格式化
// ==========================================

/**
 * 格式化数组为列表字符串
 */
export function formatList(items: string[], separator: '、' | ', ' | ' or ' = '、'): string {
  return items.join(separator);
}

/**
 * 格式化枚举范围
 */
export function formatRange(min: number, max: number): string {
  return min === max ? `${min}` : `${min} - ${max}`;
}

/**
 * 格式化坐标
 */
export function formatCoordinates(x: number, y: number, z?: number): string {
  return z ? `(${x}, ${y}, ${z})` : `(${x}, ${y})`;
}

// ==========================================
// 颜色格式化
// ==========================================

/**
 * RGB 转十六进制
 */
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * 十六进制转 RGB
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * RGB 转 HSL
 */
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

// ==========================================
// 文本格式化
// ==========================================

/**
 * 首字母大写
 */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/**
 * 标题格式化（每个单词首字母大写）
 */
export function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * 驼峰命名转换
 */
export function toCamelCase(text: string): string {
  return text
    .replace(/[-_\s]+(.)?/g, (_, char) => (char ? char.toUpperCase() : ''))
    .replace(/^[A-Z]/, (char) => char.toLowerCase());
}

/**
 * 短横线命名转换
 */
export function toKebabCase(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * 蛇形命名转换
 */
export function toSnakeCase(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

/**
 * 截断文本
 */
export function truncate(text: string, maxLength: number, suffix = '...'): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * 高亮搜索词
 */
export function highlightSearchTerm(text: string, searchTerm: string): string {
  if (!searchTerm) {
    return text;
  }

  const regex = new RegExp(`(${searchTerm})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}
