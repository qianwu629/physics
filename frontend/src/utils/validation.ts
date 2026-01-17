/**
 * 表单验证工具函数
 */

export type ValidationResult = {
  isValid: boolean;
  errors: string[];
};

export type ValidationRule<T = unknown> = {
  validate: (value: T) => boolean;
  message: string;
};

export type ValidationRules<T> = {
  [K in keyof T]?: ValidationRule<T[K]>[];
};

/**
 * 验证必填字段
 */
export function required<T>(value: T): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return true;
}

/**
 * 验证最小长度
 */
export function minLength(min: number): ValidationRule<string> {
  return {
    validate: (value) => value.length >= min,
    message: `长度不能少于 ${min} 个字符`,
  };
}

/**
 * 验证最大长度
 */
export function maxLength(max: number): ValidationRule<string> {
  return {
    validate: (value) => value.length <= max,
    message: `长度不能超过 ${max} 个字符`,
  };
}

/**
 * 验证最小值
 */
export function min(min: number): ValidationRule<number> {
  return {
    validate: (value) => value >= min,
    message: `值不能小于 ${min}`,
  };
}

/**
 * 验证最大值
 */
export function max(max: number): ValidationRule<number> {
  return {
    validate: (value) => value <= max,
    message: `值不能大于 ${max}`,
  };
}

/**
 * 验证邮箱格式
 */
export function email(value: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value);
}

/**
 * 验证手机号格式（中国大陆）
 */
export function phone(value: string): boolean {
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(value);
}

/**
 * 验证 URL 格式
 */
export function url(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * 验证数字格式
 */
export function numeric(value: string): boolean {
  return !isNaN(Number(value));
}

/**
 * 验证整数格式
 */
export function integer(value: string): boolean {
  return /^\-?\d+$/.test(value);
}

/**
 * 验证正则表达式
 */
export function pattern(regex: RegExp, message: string): ValidationRule<string> {
  return {
    validate: (value) => regex.test(value),
    message,
  };
}

/**
 * 验证值在范围内
 */
export function range(min: number, max: number): ValidationRule<number> {
  return {
    validate: (value) => value >= min && value <= max,
    message: `值必须在 ${min} 到 ${max} 之间`,
  };
}

/**
 * 验证值在枚举中
 */
export function oneOf<T>(values: T[], message?: string): ValidationRule<T> {
  return {
    validate: (value) => values.includes(value),
    message: message || `值必须是以下之一: ${values.join(', ')}`,
  };
}

/**
 * 验证对象
 */
export function validateObject<T extends Record<string, unknown>>(
  obj: T,
  rules: ValidationRules<T>,
): ValidationResult {
  const errors: string[] = [];

  for (const key in rules) {
    const fieldRules = rules[key];
    if (!fieldRules) continue;

    const value = obj[key];

    for (const rule of fieldRules) {
      if (!rule.validate(value)) {
        errors.push(`${String(key)}: ${rule.message}`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * 验证表单字段
 */
export function validateField<T>(
  value: T,
  rules: ValidationRule<T>[],
): ValidationResult {
  const errors: string[] = [];

  for (const rule of rules) {
    if (!rule.validate(value)) {
      errors.push(rule.message);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * 创建验证器工厂
 */
export function createValidator<T extends Record<string, unknown>>(
  rules: ValidationRules<T>,
) {
  return (obj: T): ValidationResult => {
    return validateObject(obj, rules);
  };
}

/**
 * 常用验证规则预设
 */
export const commonRules = {
  required: {
    validate: required,
    message: '此字段为必填项',
  },

  email: {
    validate: email,
    message: '请输入有效的邮箱地址',
  },

  phone: {
    validate: phone,
    message: '请输入有效的手机号',
  },

  url: {
    validate: url,
    message: '请输入有效的 URL',
  },

  numeric: {
    validate: numeric,
    message: '请输入有效的数字',
  },

  integer: {
    validate: integer,
    message: '请输入有效的整数',
  },
} as const;
