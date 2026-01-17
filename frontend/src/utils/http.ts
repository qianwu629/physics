/**
 * HTTP 请求和网络工具
 */

// ==========================================
// 类型定义
// ==========================================

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HttpRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export interface HttpResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Headers;
}

export interface HttpError extends Error {
  status?: number;
  statusText?: string;
  response?: unknown;
}

// ==========================================
// HTTP 错误类
// ==========================================

export class HttpClientError extends Error implements HttpError {
  status?: number;
  statusText?: string;
  response?: unknown;

  constructor(message: string, status?: number, statusText?: string, response?: unknown) {
    super(message);
    this.name = 'HttpClientError';
    this.status = status;
    this.statusText = statusText;
    this.response = response;
  }
}

// ==========================================
// URL 构建
// ==========================================

/**
 * 构建带查询参数的 URL
 */
export function buildUrl(url: string, params?: Record<string, string | number | boolean>): string {
  if (!params || Object.keys(params).length === 0) {
    return url;
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    searchParams.append(key, String(value));
  }

  const queryString = searchParams.toString();
  return queryString ? `${url}?${queryString}` : url;
}

// ==========================================
// HTTP 客户端
// ==========================================

export class HttpClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private defaultTimeout: number;

  constructor(
    baseUrl = '',
    defaultHeaders: Record<string, string> = {},
    defaultTimeout = 30000,
  ) {
    this.baseUrl = baseUrl;
    this.defaultHeaders = defaultHeaders;
    this.defaultTimeout = defaultTimeout;
  }

  /**
   * 设置默认请求头
   */
  setDefaultHeader(key: string, value: string): void {
    this.defaultHeaders[key] = value;
  }

  /**
   * 设置认证 Token
   */
  setAuthToken(token: string): void {
    this.setDefaultHeader('Authorization', `Bearer ${token}`);
  }

  /**
   * 清除认证 Token
   */
  clearAuthToken(): void {
    delete this.defaultHeaders['Authorization'];
  }

  /**
   * 发送 HTTP 请求
   */
  async request<T>(
    method: HttpMethod,
    url: string,
    options: HttpRequestOptions = {},
  ): Promise<HttpResponse<T>> {
    const {
      params,
      timeout = this.defaultTimeout,
      retries = 0,
      retryDelay = 1000,
      headers = {},
      body,
      ...restOptions
    } = options;

    const fullUrl = this.baseUrl + buildUrl(url, params);
    const requestHeaders = { ...this.defaultHeaders, ...headers };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(fullUrl, {
          method,
          headers: requestHeaders,
          body,
          signal: controller.signal,
          ...restOptions,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await this.parseErrorResponse(response);
          throw new HttpClientError(
            `HTTP ${response.status}: ${response.statusText}`,
            response.status,
            response.statusText,
            errorData,
          );
        }

        const data = await response.json();

        return {
          data,
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        };
      } catch (error) {
        lastError = error as Error;

        // 如果是中止错误（超时）或网络错误，且还有重试次数
        if (
          (error instanceof Error && error.name === 'AbortError') ||
          (error instanceof TypeError && error.message.includes('fetch'))
        ) {
          if (attempt < retries) {
            await new Promise((resolve) => setTimeout(resolve, retryDelay * (attempt + 1)));
            continue;
          }
        }

        // 其他错误直接抛出
        break;
      }
    }

    throw lastError || new HttpClientError('Request failed');
  }

  /**
   * 解析错误响应
   */
  private async parseErrorResponse(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return await response.text();
    }
  }

  /**
   * GET 请求
   */
  async get<T>(url: string, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('GET', url, options);
  }

  /**
   * POST 请求
   */
  async post<T>(url: string, data?: unknown, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('POST', url, {
      ...options,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  }

  /**
   * PUT 请求
   */
  async put<T>(url: string, data?: unknown, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('PUT', url, {
      ...options,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  }

  /**
   * PATCH 请求
   */
  async patch<T>(url: string, data?: unknown, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('PATCH', url, {
      ...options,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  }

  /**
   * DELETE 请求
   */
  async delete<T>(url: string, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('DELETE', url, options);
  }
}

// ==========================================
// 单例实例
// ==========================================

export const httpClient = new HttpClient();

// ==========================================
// 便捷函数
// ==========================================

/**
 * GET 请求
 */
export async function get<T>(url: string, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
  return httpClient.get<T>(url, options);
}

/**
 * POST 请求
 */
export async function post<T>(
  url: string,
  data?: unknown,
  options?: HttpRequestOptions,
): Promise<HttpResponse<T>> {
  return httpClient.post<T>(url, data, options);
}

/**
 * PUT 请求
 */
export async function put<T>(
  url: string,
  data?: unknown,
  options?: HttpRequestOptions,
): Promise<HttpResponse<T>> {
  return httpClient.put<T>(url, data, options);
}

/**
 * PATCH 请求
 */
export async function patch<T>(
  url: string,
  data?: unknown,
  options?: HttpRequestOptions,
): Promise<HttpResponse<T>> {
  return httpClient.patch<T>(url, data, options);
}

/**
 * DELETE 请求
 */
export async function del<T>(url: string, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
  return httpClient.delete<T>(url, options);
}

// ==========================================
// 文件上传
// ==========================================

export interface UploadOptions {
  onProgress?: (progress: number) => void;
  headers?: Record<string, string>;
}

/**
 * 上传文件
 */
export async function uploadFile<T>(
  url: string,
  file: File,
  options: UploadOptions = {},
): Promise<HttpResponse<T>> {
  const { onProgress, headers } = options;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // 上传进度
    if (onProgress) {
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = (event.loaded / event.total) * 100;
          onProgress(progress);
        }
      });
    }

    // 完成加载
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const response = {
          data: JSON.parse(xhr.responseText),
          status: xhr.status,
          statusText: xhr.statusText,
          headers: xhr.getAllResponseHeaders(),
        };
        resolve(response as HttpResponse<T>);
      } else {
        reject(
          new HttpClientError(
            `HTTP ${xhr.status}: ${xhr.statusText}`,
            xhr.status,
            xhr.statusText,
            xhr.responseText,
          ),
        );
      }
    });

    // 错误处理
    xhr.addEventListener('error', () => {
      reject(new HttpClientError('Network error'));
    });

    // 超时处理
    xhr.addEventListener('timeout', () => {
      reject(new HttpClientError('Request timeout'));
    });

    // 设置超时（30 秒）
    xhr.timeout = 30000;

    // 打开并发送请求
    xhr.open('POST', url);

    // 设置请求头
    if (headers) {
      for (const [key, value] of Object.entries(headers)) {
        xhr.setRequestHeader(key, value);
      }
    }

    const formData = new FormData();
    formData.append('file', file);

    xhr.send(formData);
  });
}

// ==========================================
// 文件下载
// ==========================================

/**
 * 下载文件
 */
export async function downloadFile(
  url: string,
  filename: string,
  options?: HttpRequestOptions,
): Promise<void> {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new HttpClientError(`HTTP ${response.status}: ${response.statusText}`);
  }

  const blob = await response.blob();

  // 创建下载链接
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();

  // 清理
  document.body.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
}
