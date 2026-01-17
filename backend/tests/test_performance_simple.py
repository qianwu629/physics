"""
后端性能基准测试（简化版）

测试目标：
- 物理计算 < 1ms
- API 响应时间 < 100ms
"""

import pytest
import time
import sys
import os

# 添加项目根目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.physics_engine import PhysicsEngine
from core.electromagnetic_engine import ElectromagneticEngine
from fastapi.testclient import TestClient
from main import app


class TestPhysicsEnginePerformance:
    """物理引擎性能基准测试"""

    def test_single_step_under_1ms(self):
        """单次物理步进应该在 1ms 内完成"""
        engine = PhysicsEngine()

        # 添加一个球体
        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[1, 0, 0],
            radius=0.5
        )

        # 预热
        for _ in range(10):
            engine.step(dt=0.01)

        # 测量 1000 次计算
        times = []
        for _ in range(1000):
            start = time.perf_counter()
            engine.step(dt=0.01)
            end = time.perf_counter()
            times.append((end - start) * 1000)  # 转换为毫秒

        avg_time = sum(times) / len(times)
        max_time = max(times)

        # 平均时间应该 < 1ms
        assert avg_time < 1.0, f"平均计算时间 {avg_time:.3f}ms 超过 1ms 目标"

        # 最坏情况应该 < 5ms
        assert max_time < 5.0, f"最大计算时间 {max_time:.3f}ms 超过 5ms 限制"

        print(f"[OK] 单次物理步进: 平均 {avg_time:.3f}ms, 最大 {max_time:.3f}ms")

    def test_continuous_step_stability(self):
        """连续步进应该保持稳定性能"""
        engine = PhysicsEngine()

        # 添加一个球体
        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[1, 0, 0],
            radius=0.5
        )

        # 模拟 60 FPS，计算 600 帧（10 秒）
        frame_times = []
        for _ in range(600):
            start = time.perf_counter()
            engine.step(dt=0.016)  # 60 FPS
            end = time.perf_counter()
            frame_times.append((end - start) * 1000)

        avg_time = sum(frame_times) / len(frame_times)
        p95_time = sorted(frame_times)[int(len(frame_times) * 0.95)]
        p99_time = sorted(frame_times)[int(len(frame_times) * 0.99)]

        # P95 应该 < 1ms
        assert p95_time < 1.0, f"P95 计算时间 {p95_time:.3f}ms 超过 1ms 目标"

        # P99 应该 < 2ms
        assert p99_time < 2.0, f"P99 计算时间 {p99_time:.3f}ms 超过 2ms 限制"

        print(f"[OK] 连续步进稳定性: 平均 {avg_time:.3f}ms, P95 {p95_time:.3f}ms, P99 {p99_time:.3f}ms")

    def test_multi_object_step_performance(self):
        """多物体步进性能测试"""
        engine = PhysicsEngine()

        # 添加 10 个球体
        for i in range(10):
            engine.add_body(
                shape="sphere",
                mass=1.0 + i * 0.1,
                position=[i * 1.0, 0, 5],
                velocity=[i * 0.1, 0, 0],
                radius=0.5
            )

        # 测量 100 次计算
        times = []
        for _ in range(100):
            start = time.perf_counter()
            engine.step(dt=0.01)
            end = time.perf_counter()
            times.append((end - start) * 1000)

        avg_time = sum(times) / len(times)

        # 10 个物体的计算应该在 2ms 内完成
        assert avg_time < 2.0, f"多物体计算时间 {avg_time:.3f}ms 超过 2ms 目标"

        print(f"[OK] 多物体步进 (10 objects): 平均 {avg_time:.3f}ms")

    def test_add_body_performance(self):
        """添加物体性能测试"""
        engine = PhysicsEngine()

        # 测量添加 100 个物体的时间
        start = time.perf_counter()
        for i in range(100):
            engine.add_body(
                shape="sphere",
                mass=1.0,
                position=[i * 0.1, 0, 5],
                velocity=[0, 0, 0],
                radius=0.5
            )
        end = time.perf_counter()

        total_time = (end - start) * 1000
        avg_time = total_time / 100

        # 平均添加时间应该 < 1ms
        assert avg_time < 1.0, f"平均添加时间 {avg_time:.3f}ms 超过 1ms 目标"

        print(f"[OK] 添加物体性能: 总计 {total_time:.3f}ms (100 个物体), 平均 {avg_time:.3f}ms")

    def test_physics_engine_throughput(self):
        """物理引擎吞吐量测试"""
        engine = PhysicsEngine()

        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[1, 0, 0],
            radius=0.5
        )

        # 测试 1 秒内的计算次数
        duration = 1.0  # 秒
        start = time.perf_counter()
        count = 0

        while (time.perf_counter() - start) < duration:
            engine.step(dt=0.01)
            count += 1

        throughput = count / duration  # 计算次数/秒

        # 吞吐量应该 > 1000 计算每秒
        assert throughput > 1000, f"吞吐量 {throughput:.0f} 计算/秒 低于目标"

        print(f"[OK] 物理引擎吞吐量: {throughput:.0f} 计算/秒")


class TestElectromagneticEnginePerformance:
    """电磁引擎性能基准测试"""

    def test_em_field_calculation_under_1ms(self):
        """电磁场计算应该在 1ms 内完成"""
        engine = ElectromagneticEngine()

        # 创建测试场景：添加带电粒子
        engine.add_charged_particle(
            shape="sphere",
            mass=1.0,
            charge=1.0,
            position=[0, 0, 0],
            velocity=[1, 0, 0]
        )

        # 设置匀强磁场
        engine.set_bfield(
            field_id="uniform_b",
            b_vector=[0, 0, 1]
        )

        # 预热
        for _ in range(10):
            engine.step_em(dt=0.001)

        # 测量 1000 次计算
        times = []
        for _ in range(1000):
            start = time.perf_counter()
            engine.step_em(dt=0.001)
            end = time.perf_counter()
            times.append((end - start) * 1000)

        avg_time = sum(times) / len(times)

        # 平均时间应该 < 1ms
        assert avg_time < 1.0, f"电磁计算时间 {avg_time:.3f}ms 超过 1ms 目标"

        print(f"[OK] 电磁场计算: 平均 {avg_time:.3f}ms")


class TestAPIPerformance:
    """API 性能基准测试"""

    def test_create_scene_under_50ms(self):
        """创建场景应该在 50ms 内完成"""
        client = TestClient(app)

        start = time.perf_counter()
        response = client.post(
            "/api/v1/uniform-motion/scenes",
            json={
                "mass": 1.0,
                "initial_position": [0, 1, 0],
                "initial_velocity": [2, 0, 0],
                "shape": "sphere",
                "color": "#FF5733",
                "radius": 0.5
            }
        )
        end = time.perf_counter()

        api_time = (end - start) * 1000

        assert response.status_code == 200
        assert api_time < 50, f"API 响应时间 {api_time:.3f}ms 超过 50ms 目标"

        print(f"[OK] 创建场景 API: {api_time:.3f}ms")

    def test_get_scene_under_10ms(self):
        """获取场景应该在 10ms 内完成"""
        client = TestClient(app)

        # 先创建场景
        create_response = client.post(
            "/api/v1/uniform-motion/scenes",
            json={
                "mass": 1.0,
                "initial_position": [0, 1, 0],
                "initial_velocity": [2, 0, 0],
                "shape": "sphere",
                "color": "#FF5733",
                "radius": 0.5
            }
        )
        scene_id = create_response.json()["scene_id"]

        # 测量获取场景时间
        times = []
        for _ in range(100):
            start = time.perf_counter()
            response = client.get(f"/api/v1/uniform-motion/scenes/{scene_id}")
            end = time.perf_counter()

            assert response.status_code == 200
            times.append((end - start) * 1000)

        avg_time = sum(times) / len(times)

        # 平均时间应该 < 10ms
        assert avg_time < 10, f"获取场景 API {avg_time:.3f}ms 超过 10ms 目标"

        print(f"[OK] 获取场景 API: 平均 {avg_time:.3f}ms")

    def test_list_presets_under_20ms(self):
        """列出预设场景应该在 20ms 内完成"""
        client = TestClient(app)

        # 测量列出预设场景时间
        start = time.perf_counter()
        response = client.get("/api/v1/uniform-motion/presets")
        end = time.perf_counter()

        api_time = (end - start) * 1000

        assert response.status_code == 200
        assert api_time < 20, f"列出预设场景 API {api_time:.3f}ms 超过 20ms 目标"

        presets = response.json()
        assert len(presets["presets"]) >= 2

        print(f"[OK] 列出预设场景 API: {api_time:.3f}ms ({len(presets['presets'])} 个预设)")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
