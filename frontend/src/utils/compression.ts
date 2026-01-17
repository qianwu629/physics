/**
 * WebSocket 消息压缩工具
 *
 * 使用 pako 库进行 DEFLATE 压缩
 * 对于较大的消息，可以显著减少传输数据量
 */

// 压缩配置
export const COMPRESSION_CONFIG = {
  // 最小压缩阈值（字节）
  // 小于此大小的消息不压缩（避免压缩开销反而增加数据量）
  MIN_COMPRESS_SIZE: 512,

  // 压缩级别 (0-9)
  // 0: 不压缩, 1: 最快, 9: 最佳压缩
  COMPRESSION_LEVEL: 6,

  // 是否启用压缩
  ENABLED: true,
};

/**
 * 压缩消息
 * @param data - 原始字符串数据
 * @returns 压缩后的 Uint8Array
 */
export async function compressMessage(data: string): Promise<Uint8Array> {
  // 检查是否需要压缩
  const dataSize = new Blob([data]).size;
  if (dataSize < COMPRESSION_CONFIG.MIN_COMPRESS_SIZE) {
    // 小消息不压缩，直接转换为 Uint8Array
    return new TextEncoder().encode(data);
  }

  try {
    // 动态导入 pako（按需加载）
    const pako = await import('pako');

    // 将字符串转换为字节数组
    const inputBytes = new TextEncoder().encode(data);

    // 使用 DEFLATE 压缩
    const compressed = pako.deflateRaw(inputBytes, {
      level: COMPRESSION_CONFIG.COMPRESSION_LEVEL,
    });

    return compressed;
  } catch (error) {
    console.warn('压缩失败，发送原始数据:', error);
    return new TextEncoder().encode(data);
  }
}

/**
 * 解压缩消息
 * @param data - 接收到的二进制数据
 * @param isCompressed - 是否已压缩
 * @returns 解压后的字符串
 */
export async function decompressMessage(data: ArrayBuffer | Uint8Array, isCompressed: boolean): Promise<string> {
  try {
    const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;

    if (!isCompressed) {
      // 未压缩，直接解码
      return new TextDecoder().decode(bytes);
    }

    // 动态导入 pako
    const pako = await import('pako');

    // 解压缩
    const decompressed = pako.inflateRaw(bytes);

    // 解码为字符串
    return new TextDecoder().decode(decompressed);
  } catch (error) {
    console.error('解压失败:', error);
    throw new Error('消息解压失败');
  }
}

/**
 * 判断消息是否需要压缩
 * @param data - 消息字符串
 * @returns 是否需要压缩
 */
export function shouldCompress(data: string): boolean {
  if (!COMPRESSION_CONFIG.ENABLED) {
    return false;
  }

  const size = new Blob([data]).size;
  return size >= COMPRESSION_CONFIG.MIN_COMPRESS_SIZE;
}

/**
 * 计算压缩率
 * @param original - 原始数据大小
 * @param compressed - 压缩后数据大小
 * @returns 压缩率百分比（例如 70 表示压缩到 30%）
 */
export function calculateCompressionRatio(original: number, compressed: number): number {
  if (original === 0) return 0;
  return ((original - compressed) / original) * 100;
}

/**
 * 压缩统计
 */
export class CompressionStats {
  private totalMessages = 0;
  private compressedMessages = 0;
  private totalOriginalSize = 0;
  private totalCompressedSize = 0;

  record(originalSize: number, compressedSize: number): void {
    this.totalMessages++;
    this.totalOriginalSize += originalSize;
    this.totalCompressedSize += compressedSize;

    if (compressedSize < originalSize) {
      this.compressedMessages++;
    }
  }

  getStats(): {
    totalMessages: number;
    compressedMessages: number;
    compressionRatio: number;
    avgCompressionRatio: number;
  } {
    return {
      totalMessages: this.totalMessages,
      compressedMessages: this.compressedMessages,
      compressionRatio: this.totalMessages > 0
        ? (this.compressedMessages / this.totalMessages) * 100
        : 0,
      avgCompressionRatio: this.totalOriginalSize > 0
        ? calculateCompressionRatio(this.totalOriginalSize, this.totalCompressedSize)
        : 0,
    };
  }

  reset(): void {
    this.totalMessages = 0;
    this.compressedMessages = 0;
    this.totalOriginalSize = 0;
    this.totalCompressedSize = 0;
  }
}

// 全局压缩统计实例
export const globalCompressionStats = new CompressionStats();
