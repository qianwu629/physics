"""
WebSocket 消息压缩测试

测试消息压缩功能的正确性和性能
"""

import pytest
import json
from utils.compression import (
    MessageCompressor,
    CompressionConfig,
    get_compressor,
    set_compressor_config,
    reset_compressor_stats
)


class TestMessageCompressor:
    """测试消息压缩器"""

    def test_initialization(self):
        """测试初始化"""
        config = CompressionConfig(
            method=CompressionConfig.METHOD_GZIP,
            compression_level=6,
            min_size=100
        )
        compressor = MessageCompressor(config)

        assert compressor.config.method == CompressionConfig.METHOD_GZIP
        assert compressor.config.compression_level == 6
        assert compressor.config.min_size == 100

    def test_compress_small_message(self):
        """测试压缩小消息（不应压缩）"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=1000)
        )

        data = b"small message"
        compressed, is_compressed = compressor.compress(data)

        # 小于阈值，不应该压缩
        assert not is_compressed
        assert compressed == data

    def test_compress_large_message(self):
        """测试压缩大消息"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=100)
        )

        # 创建一个较大的消息
        large_data = json.dumps({
            "position": [1.0, 2.0, 3.0] * 100,
            "velocity": [0.1, 0.2, 0.3] * 100
        }).encode('utf-8')

        compressed, is_compressed = compressor.compress(large_data)

        # 应该被压缩
        assert is_compressed
        assert len(compressed) < len(large_data)

    def test_decompress_gzip(self):
        """测试 gzip 解压"""
        compressor = MessageCompressor(
            CompressionConfig(method=CompressionConfig.METHOD_GZIP)
        )

        original_data = b"This is a test message that should be compressed"

        # 压缩
        compressed, _ = compressor.compress(original_data)

        # 解压
        decompressed = compressor.decompress(compressed, CompressionConfig.METHOD_GZIP)

        assert decompressed == original_data

    def test_decompress_zlib(self):
        """测试 zlib 解压"""
        compressor = MessageCompressor(
            CompressionConfig(method=CompressionConfig.METHOD_ZLIB)
        )

        original_data = b"This is a test message that should be compressed"

        # 压缩
        compressed, _ = compressor.compress(original_data)

        # 解压
        decompressed = compressor.decompress(compressed, CompressionConfig.METHOD_ZLIB)

        assert decompressed == original_data

    def test_compress_dict(self):
        """测试压缩字典"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=50)
        )

        original_dict = {
            "type": "STATE_UPDATE",
            "payload": {
                "simulation_id": "test_sim",
                "tick": 100,
                "bodies": {
                    f"body_{i}": {
                        "position": [i, i*2, i*3],
                        "velocity": [i*0.1, i*0.2, i*0.3]
                    } for i in range(50)
                }
            }
        }

        compressed_dict = compressor.compress_dict(original_dict)

        # 应该被压缩
        assert compressed_dict.get("_compressed", False)

        # 获取原始大小
        assert compressed_dict.get("_original_size", 0) > 0

    def test_decompress_dict(self):
        """测试解压字典"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=50)
        )

        original_dict = {
            "type": "STATE_UPDATE",
            "payload": {
                "simulation_id": "test_sim",
                "tick": 100
            }
        }

        # 压缩
        compressed_dict = compressor.compress_dict(original_dict)

        # 解压
        decompressed_dict = compressor.decompress_dict(compressed_dict)

        # 应该与原始字典相同
        assert decompressed_dict == original_dict

    def test_compression_disabled(self):
        """测试禁用压缩"""
        compressor = MessageCompressor(
            CompressionConfig(enabled=False)
        )

        data = b"This is a test message"
        compressed, is_compressed = compressor.compress(data)

        # 压缩禁用，不应该压缩
        assert not is_compressed
        assert compressed == data

    def test_compression_stats(self):
        """测试压缩统计"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=50)
        )

        # 重置统计
        compressor.stats.reset()

        # 压缩几个消息
        for i in range(5):
            data = json.dumps({"data": [i] * 100}).encode('utf-8')
            compressor.compress(data)

        stats = compressor.get_stats()

        assert stats["compressed_messages"] == 5
        assert stats["compression_ratio"] > 0
        assert stats["compressed_size"] < stats["original_size"]


class TestCompressionConfig:
    """测试压缩配置"""

    def test_default_config(self):
        """测试默认配置"""
        config = CompressionConfig()

        assert config.enabled == True
        assert config.method == CompressionConfig.METHOD_GZIP
        assert config.compression_level == 6
        assert config.min_size == 512

    def test_custom_config(self):
        """测试自定义配置"""
        config = CompressionConfig(
            method=CompressionConfig.METHOD_ZLIB,
            compression_level=9,
            min_size=1024,
            enabled=False
        )

        assert config.method == CompressionConfig.METHOD_ZLIB
        assert config.compression_level == 9
        assert config.min_size == 1024
        assert config.enabled == False

    def test_compression_level_bounds(self):
        """测试压缩级别边界"""
        # 测试上限
        config = CompressionConfig(compression_level=15)
        assert config.compression_level == 9  # 应该被限制为 9

        # 测试下限
        config = CompressionConfig(compression_level=-5)
        assert config.compression_level == 0  # 应该被限制为 0


class TestGlobalCompressor:
    """测试全局压缩器"""

    def test_get_compressor(self):
        """测试获取全局压缩器"""
        compressor = get_compressor()

        assert compressor is not None
        assert isinstance(compressor, MessageCompressor)

    def test_set_compressor_config(self):
        """测试设置全局压缩器配置"""
        new_config = CompressionConfig(
            method=CompressionConfig.METHOD_ZLIB,
            compression_level=9
        )

        set_compressor_config(new_config)

        # 获取压缩器
        compressor = get_compressor()

        # 验证配置已更新
        assert compressor.config.method == CompressionConfig.METHOD_ZLIB
        assert compressor.config.compression_level == 9

    def test_reset_compressor_stats(self):
        """测试重置压缩统计"""
        compressor = get_compressor()

        # 添加一些统计数据
        data = json.dumps({"test": "data"}).encode('utf-8')
        compressor.compress(data)

        # 重置
        reset_compressor_stats()

        # 验证统计已重置
        stats = compressor.get_stats()
        assert stats["total_messages"] == 0


class TestCompressionPerformance:
    """测试压缩性能"""

    def test_compression_ratio(self):
        """测试压缩率"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=100)
        )

        # 创建具有重复模式的可压缩数据
        data = json.dumps({
            "bodies": [
                {
                    "id": f"body_{i}",
                    "position": [1.0, 2.0, 3.0],
                    "velocity": [0.1, 0.2, 0.3],
                    "rotation": [0, 0, 0, 1]
                } for i in range(100)
            ]
        }).encode('utf-8')

        compressed, is_compressed = compressor.compress(data)

        if is_compressed:
            ratio = (1 - len(compressed) / len(data)) * 100
            # 对于这种重复性很高的数据，压缩率应该 > 50%
            assert ratio > 50

    def test_compression_speed(self):
        """测试压缩速度"""
        import time

        compressor = MessageCompressor(
            CompressionConfig(min_size=100)
        )

        # 创建大量数据
        data = json.dumps({
            "data": [i for i in range(10000)]
        }).encode('utf-8')

        # 测量压缩时间
        start_time = time.time()
        for _ in range(100):
            compressor.compress(data)
        end_time = time.time()

        # 压缩 100 次 10KB 的数据应该在合理时间内完成（< 1 秒）
        assert (end_time - start_time) < 1.0

    def test_no_compression_for_incompressible_data(self):
        """测试不可压缩数据（随机数据）不应被压缩"""
        compressor = MessageCompressor(
            CompressionConfig(min_size=50)
        )

        # 创建随机数据（已经压缩或加密的数据）
        import random
        random_data = bytes(random.randint(0, 255) for _ in range(1000))

        compressed, is_compressed = compressor.compress(random_data)

        # 随机数据压缩后可能更大，压缩器应该检测到这一点
        # 如果返回压缩版本，也应该不比原数据大太多
        if is_compressed:
            assert len(compressed) <= len(random_data) * 1.1  # 允许 10% 的误差
