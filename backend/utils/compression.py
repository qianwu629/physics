"""
WebSocket 消息压缩工具

支持使用 gzip 或 zlib 压缩 WebSocket 消息，
减少网络带宽使用，特别是在高频物理仿真中。
"""

import gzip
import zlib
import json
import logging
from typing import Dict, Any, Optional, Tuple
from dataclasses import dataclass, field
from datetime import datetime

logger = logging.getLogger(__name__)


@dataclass
class CompressionStats:
    """压缩统计信息"""
    total_messages: int = 0
    compressed_messages: int = 0
    original_size: int = 0
    compressed_size: int = 0
    compression_ratio: float = 0.0
    last_reset: datetime = field(default_factory=datetime.now)

    def reset(self):
        """重置统计"""
        self.total_messages = 0
        self.compressed_messages = 0
        self.original_size = 0
        self.compressed_size = 0
        self.compression_ratio = 0.0
        self.last_reset = datetime.now()

    def update(self, original_size: int, compressed_size: int):
        """更新统计"""
        self.total_messages += 1
        self.compressed_messages += 1
        self.original_size += original_size
        self.compressed_size += compressed_size
        if self.original_size > 0:
            self.compression_ratio = (1 - self.compressed_size / self.original_size) * 100


class CompressionConfig:
    """压缩配置"""

    # 压缩方法
    METHOD_GZIP = "gzip"
    METHOD_ZLIB = "zlib"
    METHOD_NONE = "none"

    # 默认配置
    DEFAULT_METHOD = METHOD_GZIP
    DEFAULT_COMPRESSION_LEVEL = 6  # 0-9，默认 6
    DEFAULT_MIN_SIZE = 512  # 小于此大小的消息不压缩（字节）
    DEFAULT_ENABLED = False  # 默认禁用压缩，因为前端不支持解压

    def __init__(
        self,
        method: str = DEFAULT_METHOD,
        compression_level: int = DEFAULT_COMPRESSION_LEVEL,
        min_size: int = DEFAULT_MIN_SIZE,
        enabled: bool = DEFAULT_ENABLED
    ):
        """
        初始化压缩配置

        Args:
            method: 压缩方法 ('gzip', 'zlib', 'none')
            compression_level: 压缩级别 (0-9)，越大压缩率越高但越慢
            min_size: 最小压缩阈值，小于此大小的消息不压缩
            enabled: 是否启用压缩
        """
        self.method = method
        self.compression_level = max(0, min(9, compression_level))
        self.min_size = min_size
        self.enabled = enabled


class MessageCompressor:
    """消息压缩器"""

    def __init__(self, config: Optional[CompressionConfig] = None):
        """
        初始化消息压缩器

        Args:
            config: 压缩配置，默认使用默认配置
        """
        self.config = config or CompressionConfig()
        self.stats = CompressionStats()
        logger.info(f"消息压缩器初始化: method={self.config.method}, enabled={self.config.enabled}")

    def should_compress(self, data: bytes) -> bool:
        """
        判断是否应该压缩数据

        Args:
            data: 待判断的数据

        Returns:
            是否应该压缩
        """
        if not self.config.enabled:
            return False

        if self.config.method == CompressionConfig.METHOD_NONE:
            return False

        # 检查数据大小
        if len(data) < self.config.min_size:
            return False

        return True

    def compress(self, data: bytes) -> Tuple[bytes, bool]:
        """
        压缩数据

        Args:
            data: 待压缩的数据

        Returns:
            (压缩后的数据, 是否压缩)
        """
        if not self.should_compress(data):
            return data, False

        try:
            if self.config.method == CompressionConfig.METHOD_GZIP:
                compressed = gzip.compress(
                    data,
                    compresslevel=self.config.compression_level
                )
            elif self.config.method == CompressionConfig.METHOD_ZLIB:
                compressed = zlib.compress(
                    data,
                    level=self.config.compression_level
                )
            else:
                return data, False

            # 更新统计
            self.stats.update(len(data), len(compressed))

            # 检查压缩是否有效（压缩后应该更小）
            if len(compressed) < len(data):
                return compressed, True
            else:
                # 压缩后反而变大，返回原数据
                return data, False

        except Exception as e:
            logger.error(f"压缩失败: {e}")
            return data, False

    def decompress(self, data: bytes, method: str) -> bytes:
        """
        解压数据

        Args:
            data: 待解压的数据
            method: 压缩方法

        Returns:
            解压后的数据
        """
        try:
            if method == CompressionConfig.METHOD_GZIP:
                return gzip.decompress(data)
            elif method == CompressionConfig.METHOD_ZLIB:
                return zlib.decompress(data)
            else:
                return data
        except Exception as e:
            logger.error(f"解压失败: {e}")
            return data

    def compress_dict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        压缩字典数据

        Args:
            data: 待压缩的字典

        Returns:
            包含压缩数据的字典
        """
        # 转换为 JSON
        json_str = json.dumps(data, separators=(',', ':'))
        json_bytes = json_str.encode('utf-8')

        # 压缩
        compressed, is_compressed = self.compress(json_bytes)

        # 如果压缩了，标记为压缩消息
        if is_compressed:
            return {
                "_compressed": True,
                "_method": self.config.method,
                "_original_size": len(json_bytes),
                "_compressed_size": len(compressed),
                "data": compressed.hex()  # 转为 hex 字符串便于传输
            }
        else:
            return data

    def decompress_dict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        解压字典数据

        Args:
            data: 待解压的字典

        Returns:
            解压后的字典
        """
        # 检查是否是压缩消息
        if not data.get("_compressed", False):
            return data

        try:
            # 获取压缩方法和数据
            method = data.get("_method", CompressionConfig.METHOD_GZIP)
            compressed_data = bytes.fromhex(data.get("data", ""))

            # 解压
            decompressed = self.decompress(compressed_data, method)

            # 解析 JSON
            return json.loads(decompressed.decode('utf-8'))

        except Exception as e:
            logger.error(f"解压字典失败: {e}")
            return data

    def get_stats(self) -> Dict[str, Any]:
        """
        获取压缩统计信息

        Returns:
            统计信息字典
        """
        return {
            "total_messages": self.stats.total_messages,
            "compressed_messages": self.stats.compressed_messages,
            "original_size": self.stats.original_size,
            "compressed_size": self.stats.compressed_size,
            "compression_ratio": self.stats.compression_ratio,
            "compression_enabled": self.config.enabled,
            "compression_method": self.config.method,
            "min_size_threshold": self.config.min_size
        }


# 全局压缩器实例
_global_compressor: Optional[MessageCompressor] = None


def get_compressor() -> MessageCompressor:
    """获取全局压缩器实例"""
    global _global_compressor
    if _global_compressor is None:
        _global_compressor = MessageCompressor()
    return _global_compressor


def set_compressor_config(config: CompressionConfig):
    """设置全局压缩器配置"""
    global _global_compressor
    _global_compressor = MessageCompressor(config)


def reset_compressor_stats():
    """重置压缩统计"""
    compressor = get_compressor()
    compressor.stats.reset()
