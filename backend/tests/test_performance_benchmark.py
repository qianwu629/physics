"""
后端性能基准测试

测试目标：
- 物理计算 < 1ms
- API 响应时间 < 100ms
- 并发请求处理能力
"""

import pytest
import time
import asyncio
from httpx import AsyncClient
from fastapi.testclient import TestClient
import sys
import os

# 添加项目根目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from core.physics_engine import PhysicsEngine
from core.electromagnetic_engine import ElectromagneticEngine


class TestPhysicsPerformance:
    """物理引擎性能基准测试"""

    def test_single_physics_calculation_under_1ms(self):
        """单次物理计算应该在 1ms 内完成"""
        engine = PhysicsEngine()

        # 创建测试场景
        engine.load_scene(
            scene_id="uniform_motion_basic",
            params={"velocity_x": 1.0, "mass": 1.0, "gravity": 9.8}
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

        print(f"✓ 单次物理计算: 平均 {avg_time:.3f}ms, 最大 {max_time:.3f}ms")

    def test_continuous_calculation_stability(self):
        """连续计算应该保持稳定性能"""
        engine = PhysicsEngine()

        engine.load_scene(
            scene_id="uniform_motion_basic",
            params={"velocity_x": 1.0, "mass": 1.0, "gravity": 9.8}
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

        print(f"✓ 连续计算稳定性: 平均 {avg_time:.3f}ms, P95 {p95_time:.3f}ms, P99 {p99_time:.3f}ms")

    def test_multi_object_calculation_performance(self):
        """多物体计算性能测试"""
        engine = PhysicsEngine()

        # 创建多物体场景
        params = {}
        for i in range(10):
            params[f"obj{i}_x"] = i * 1.0
            params[f"obj{i}_mass"] = 1.0 + i * 0.1

        engine.load_scene(
            scene_id="multi_object_test",
            params=params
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

        print(f"✓ 多物体计算 (10 objects): 平均 {avg_time:.3f}ms")


class TestElectromagneticPerformance:
    """电磁引擎性能基准测试"""

    def test_em_field_calculation_under_1ms(self):
        """电磁场计算应该在 1ms 内完成"""
        engine = ElectromagneticEngine()

        # 创建测试场景
        engine.load_scene(
            scene_id="charged_particle_in_magnetic_field",
            params={
                "charge": 1.6e-19,
                "mass": 9.11e-31,
                "B_field": 1.0,
                "E_field": 0.0
            }
        )

        # 测量 1000 次计算
        times = []
        for _ in range(1000):
            start = time.perf_counter()
            engine.step(dt=0.01)
            end = time.perf_counter()
            times.append((end - start) * 1000)

        avg_time = sum(times) / len(times)

        # 平均时间应该 < 1ms
        assert avg_time < 1.0, f"电磁计算时间 {avg_time:.3f}ms 超过 1ms 目标"

        print(f"✓ 电磁场计算: 平均 {avg_time:.3f}ms")


class TestAPIPerformance:
    """API 性能基准测试"""

    def test_create_simulation_under_50ms(self):
        """创建仿真应该在 50ms 内完成"""
        client = TestClient(app)

        start = time.perf_counter()
        response = client.post(
            "/api/v1/simulation",
            json={
                "scene_id": "uniform_motion_basic",
                "params": {
                    "velocity_x": 1.0,
                    "mass": 1.0,
                    "gravity": 9.8
                }
            }
        )
        end = time.perf_counter()

        api_time = (end - start) * 1000

        assert response.status_code == 200
        assert api_time < 50, f"API 响应时间 {api_time:.3f}ms 超过 50ms 目标"

        print(f"✓ 创建仿真 API: {api_time:.3f}ms")

    def test_start_simulation_under_20ms(self):
        """启动仿真应该在 20ms 内完成"""
        client = TestClient(app)

        # 先创建仿真
        create_response = client.post(
            "/api/v1/simulation",
            json={
                "scene_id": "uniform_motion_basic",
                "params": {
                    "velocity_x": 1.0,
                    "mass": 1.0,
                    "gravity": 9.8
                }
            }
        )
        sim_id = create_response.json()["simulation_id"]

        # 测量启动时间
        start = time.perf_counter()
        response = client.post(f"/api/v1/simulation/{sim_id}/start")
        end = time.perf_counter()

        api_time = (end - start) * 1000

        assert response.status_code == 200
        assert api_time < 20, f"启动仿真 API {api_time:.3f}ms 超过 20ms 目标"

        print(f"✓ 启动仿真 API: {api_time:.3f}ms")

    def test_get_state_under_10ms(self):
        """获取状态应该在 10ms 内完成"""
        client = TestClient(app)

        # 创建并启动仿真
        create_response = client.post(
            "/api/v1/simulation",
            json={
                "scene_id": "uniform_motion_basic",
                "params": {
                    "velocity_x": 1.0,
                    "mass": 1.0,
                    "gravity": 9.8
                }
            }
        )
        sim_id = create_response.json()["simulation_id"]

        client.post(f"/api/v1/simulation/{sim_id}/start")
        time.sleep(0.1)  # 等待一些计算

        # 测量获取状态时间
        times = []
        for _ in range(100):
            start = time.perf_counter()
            response = client.get(f"/api/v1/simulation/{sim_id}/state")
            end = time.perf_counter()

            assert response.status_code == 200
            times.append((end - start) * 1000)

        avg_time = sum(times) / len(times)

        # 平均时间应该 < 10ms
        assert avg_time < 10, f"获取状态 API {avg_time:.3f}ms 超过 10ms 目标"

        print(f"✓ 获取状态 API: 平均 {avg_time:.3f}ms")


class TestConcurrentRequests:
    """并发请求性能测试"""

    @pytest.mark.asyncio
    async def test_concurrent_simulation_creation(self):
        """并发创建仿真应该保持性能"""
        async with AsyncClient(app=app, base_url="http://test") as client:

            async def create_simulation():
                return await client.post(
                    "/api/v1/simulation",
                    json={
                        "scene_id": "uniform_motion_basic",
                        "params": {
                            "velocity_x": 1.0,
                            "mass": 1.0,
                            "gravity": 9.8
                        }
                    }
                )

            # 并发创建 10 个仿真
            start = time.perf_counter()
            tasks = [create_simulation() for _ in range(10)]
            responses = await asyncio.gather(*tasks)
            end = time.perf_counter()

            total_time = (end - start) * 1000
            avg_time = total_time / 10

            # 所有请求都应该成功
            for response in responses:
                assert response.status_code == 200

            # 平均每个请求应该 < 100ms
            assert avg_time < 100, f"并发创建平均时间 {avg_time:.3f}ms 超过 100ms"

            print(f"✓ 并发创建仿真 (10 并发): 总计 {total_time:.3f}ms, 平均 {avg_time:.3f}ms")

    @pytest.mark.asyncio
    async def test_concurrent_state_requests(self):
        """并发状态请求应该保持性能"""
        async with AsyncClient(app=app, base_url="http://test") as client:

            # 创建仿真
            create_response = await client.post(
                "/api/v1/simulation",
                json={
                    "scene_id": "uniform_motion_basic",
                    "params": {
                        "velocity_x": 1.0,
                        "mass": 1.0,
                        "gravity": 9.8
                    }
                }
            )
            sim_id = create_response.json()["simulation_id"]

            # 启动仿真
            await client.post(f"/api/v1/simulation/{sim_id}/start")
            await asyncio.sleep(0.1)

            # 并发获取状态
            async def get_state():
                return await client.get(f"/api/v1/simulation/{sim_id}/state")

            start = time.perf_counter()
            tasks = [get_state() for _ in range(50)]
            responses = await asyncio.gather(*tasks)
            end = time.perf_counter()

            total_time = (end - start) * 1000
            avg_time = total_time / 50

            # 所有请求都应该成功
            for response in responses:
                assert response.status_code == 200

            # 平均每个请求应该 < 20ms
            assert avg_time < 20, f"并发状态获取平均时间 {avg_time:.3f}ms 超过 20ms"

            print(f"✓ 并发状态获取 (50 并发): 总计 {total_time:.3f}ms, 平均 {avg_time:.3f}ms")


class TestMemoryEfficiency:
    """内存效率测试"""

    def test_simulation_creation_memory(self):
        """仿真创建不应该消耗过多内存"""
        import gc
        import sys

        # 强制垃圾回收
        gc.collect()

        # 获取初始内存（近似）
        initial_objects = len(gc.get_objects())

        client = TestClient(app)

        # 创建 100 个仿真
        sim_ids = []
        for _ in range(100):
            response = client.post(
                "/api/v1/simulation",
                json={
                    "scene_id": "uniform_motion_basic",
                    "params": {
                        "velocity_x": 1.0,
                        "mass": 1.0,
                        "gravity": 9.8
                    }
                }
            )
            sim_ids.append(response.json()["simulation_id"])

        # 强制垃圾回收
        gc.collect()

        # 获取最终内存（近似）
        final_objects = len(gc.get_objects())
        object_growth = final_objects - initial_objects

        # 对象增长应该合理（每个仿真 < 1000 个对象）
        avg_objects_per_sim = object_growth / 100
        assert avg_objects_per_sim < 1000, f"每个仿真平均 {avg_objects_per_sim:.0f} 个对象，超过限制"

        print(f"✓ 内存效率: 100 个仿真增加 {object_growth} 个对象，平均 {avg_objects_per_sim:.0f} 个/仿真")


class TestThroughput:
    """吞吐量测试"""

    def test_physics_engine_throughput(self):
        """物理引擎吞吐量测试"""
        engine = PhysicsEngine()

        engine.load_scene(
            scene_id="uniform_motion_basic",
            params={"velocity_x": 1.0, "mass": 1.0, "gravity": 9.8}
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

        print(f"✓ 物理引擎吞吐量: {throughput:.0f} 计算/秒")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
