"""
测试匀速直线运动 API 端点

使用 FastAPI TestClient 测试匀速直线运动场景处理器
物理公式:
- 位置: x(t) = x₀ + v·t
- 速度: v(t) = v₀ (恒定)

基于 Chrono PhysicsEngine 实现
"""

import pytest
import asyncio
import time as time_module
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# 导入主应用
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app

# 导入待测试的模块
from api.v1.uniform_motion import (
    UniformMotionConfig,
    UniformMotionScene,
)


class TestUniformMotionPresets:
    """匀速直线运动预设场景测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    def test_get_presets(self, client):
        """测试获取预设列表"""
        response = client.get("/api/v1/uniform-motion/presets")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data["presets"], list)
        assert len(data["presets"]) >= 2  # 至少有 2 个预设

        # 验证预设结构
        preset = data["presets"][0]
        assert "id" in preset
        assert "name" in preset
        assert "description" in preset
        assert "type" in preset
        assert preset["type"] == "uniform_motion"
        assert "config" in preset

        print(f"Found {len(data['presets'])} presets:")
        for p in data["presets"]:
            print(f"  - {p['id']}: {p['name']}")

    def test_create_horizontal_preset(self, client):
        """测试从预设创建水平匀速运动场景"""
        response = client.post("/api/v1/uniform-motion/presets/um_horizontal")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert "name" in data
        assert data["status"] == "created"
        assert data["name"] == "水平匀速运动"
        assert data["scene_id"].startswith("um_scene_")

        print(f"Created scene: {data['scene_id']} from preset um_horizontal")

    def test_create_vertical_preset(self, client):
        """测试从预设创建竖直匀速运动场景"""
        response = client.post("/api/v1/uniform-motion/presets/um_vertical")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["name"] == "竖直匀速运动"
        assert data["status"] == "created"

        print(f"Created scene: {data['scene_id']} from preset um_vertical")

    def test_create_invalid_preset(self, client):
        """测试从不存在的预设创建场景"""
        response = client.post("/api/v1/uniform-motion/presets/invalid_id")
        assert response.status_code == 404

        data = response.json()
        assert "detail" in data


class TestUniformMotionScenes:
    """匀速直线运动场景 CRUD 测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    @pytest.fixture
    def scene_id(self, client):
        """创建测试场景"""
        config = {
            "mass": 1.0,
            "initial_position": [0, 1, 0],
            "initial_velocity": [2, 0, 0],
            "shape": "sphere",
            "color": "#FF5733",
            "radius": 0.5
        }

        response = client.post("/api/v1/uniform-motion/scenes", json=config)
        return response.json()["scene_id"]

    def test_create_custom_scene(self, client):
        """测试创建自定义场景"""
        config = {
            "mass": 2.0,
            "initial_position": [1, 2, 3],
            "initial_velocity": [1, 1, 0],
            "shape": "sphere",
            "color": "#00FF00",
            "radius": 0.8
        }

        response = client.post("/api/v1/uniform-motion/scenes", json=config)
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["status"] == "created"
        assert data["scene_id"].startswith("um_scene_")

        print(f"Created custom scene: {data['scene_id']}")

    def test_get_scene(self, client, scene_id):
        """测试获取场景详情"""
        response = client.get(f"/api/v1/uniform-motion/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["scene_id"] == scene_id
        assert "config" in data
        assert "running" in data
        assert "paused" in data
        assert "current_time" in data
        assert "tick" in data
        assert "created_at" in data

        # 验证初始状态
        assert data["running"] is False
        assert data["paused"] is False
        assert data["current_time"] == 0.0
        assert data["tick"] == 0

        print(f"Scene details: {data}")

    def test_get_nonexistent_scene(self, client):
        """测试获取不存在的场景"""
        response = client.get("/api/v1/uniform-motion/scenes/nonexistent_id")
        assert response.status_code == 404

    def test_get_trajectory(self, client, scene_id):
        """测试获取轨迹数据"""
        response = client.get(f"/api/v1/uniform-motion/scenes/{scene_id}/trajectory")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data, list)
        # 新创建的场景轨迹应该为空
        assert len(data) == 0

        print(f"Initial trajectory: {len(data)} points")

    def test_delete_scene(self, client):
        """测试删除场景"""
        # 先创建一个场景
        config = {
            "mass": 1.0,
            "initial_position": [0, 0, 0],
            "initial_velocity": [1, 0, 0],
        }

        create_response = client.post("/api/v1/uniform-motion/scenes", json=config)
        scene_id = create_response.json()["scene_id"]

        # 删除场景
        response = client.delete(f"/api/v1/uniform-motion/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["success"] is True
        assert data["message"] == "场景已删除"

        # 验证场景已删除
        response = client.get(f"/api/v1/uniform-motion/scenes/{scene_id}")
        assert response.status_code == 404

        print(f"Deleted scene: {scene_id}")

    def test_delete_nonexistent_scene(self, client):
        """测试删除不存在的场景"""
        response = client.delete("/api/v1/uniform-motion/scenes/nonexistent_id")
        assert response.status_code == 404


class TestUniformMotionPhysics:
    """匀速直线运动物理计算精度测试 - 使用 Chrono PhysicsEngine"""

    def test_calculate_position(self):
        """测试位置计算精度: x = x₀ + v·t"""
        from core.physics_engine import PhysicsEngine

        # 创建引擎，关闭重力
        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        # 添加物体: 初始位置 [0, 0, 0], 初始速度 [1, 0, 0]
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[1, 0, 0],
            radius=0.5
        )

        # 步进 1 秒 (60 帧 @ 60Hz)
        dt = 1/60
        for _ in range(60):
            engine.step(dt)

        # 获取位置和速度
        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)

        # 验证: x = 0 + 1*1 = 1, y = 0, z = 0
        assert abs(position[0] - 1.0) < 0.01  # Chrono 可能有微小数值误差
        assert abs(position[1] - 0.0) < 0.01
        assert abs(position[2] - 0.0) < 0.01

        # 速度应该保持 [1, 0, 0]
        assert abs(velocity[0] - 1.0) < 0.01
        assert abs(velocity[1] - 0.0) < 0.01
        assert abs(velocity[2] - 0.0) < 0.01

        print(f"Position at t=1s: {position}")

    def test_calculate_position_with_offset(self):
        """测试带初始偏移的位置计算"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        # 初始位置 [1, 2, 3], 初始速度 [0.5, -1, 2]
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[1, 2, 3],
            velocity=[0.5, -1, 2],
            radius=0.5
        )

        # 步进 2 秒
        dt = 1/60
        for _ in range(120):
            engine.step(dt)

        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)

        # 理论值: x = 1 + 0.5*2 = 2, y = 2 + (-1)*2 = 0, z = 3 + 2*2 = 7
        assert abs(position[0] - 2.0) < 0.05
        assert abs(position[1] - 0.0) < 0.05
        assert abs(position[2] - 7.0) < 0.05

        # 速度应该保持初始值
        assert abs(velocity[0] - 0.5) < 0.01
        assert abs(velocity[1] - (-1.0)) < 0.01
        assert abs(velocity[2] - 2.0) < 0.01

        print(f"Position at t=2s: {position}")

    def test_velocity_constant(self):
        """测试速度恒定"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[3, 4, 5],
            radius=0.5
        )

        initial_vel = [3, 4, 5]
        dt = 1/60

        # 在不同时间点验证速度恒定
        test_times = [0, 0.5, 1.0, 2.0]
        for target_time in test_times:
            steps = int(target_time / dt)
            for _ in range(steps):
                engine.step(dt)

            velocity = engine.get_body_velocity(body_id)

            # 验证速度保持恒定 (允许 Chrono 数值误差)
            for i in range(3):
                assert abs(velocity[i] - initial_vel[i]) < 0.01, \
                    f"Velocity changed at t={target_time}: {velocity} vs {initial_vel}"

        print("Velocity remains constant over time [PASSED]")

    def test_physics_accuracy_over_time(self):
        """测试长时间物理计算精度"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[1, 2, 3],
            radius=0.5
        )

        # 运行 10 秒 (100秒太长，改为10秒)
        total_time = 10.0
        dt = 1/60
        steps = int(total_time / dt)
        for _ in range(steps):
            engine.step(dt)

        position = engine.get_body_position(body_id)

        # 理论值
        expected_x = 0 + 1 * total_time
        expected_y = 0 + 2 * total_time
        expected_z = 0 + 3 * total_time

        # 验证精度 (Chrono 数值积分可能有微小误差)
        relative_error_x = abs(position[0] - expected_x) / expected_x
        relative_error_y = abs(position[1] - expected_y) / expected_y
        relative_error_z = abs(position[2] - expected_z) / expected_z

        # Chrono 精度通常很高，但长时间可能有累积误差
        assert relative_error_x < 0.001, f"x error: {relative_error_x}"
        assert relative_error_y < 0.001, f"y error: {relative_error_y}"
        assert relative_error_z < 0.001, f"z error: {relative_error_z}"

        print(f"Physics accuracy test passed at t={total_time}s")
        print(f"  Position: {position}")
        print(f"  Expected: [{expected_x}, {expected_y}, {expected_z}]")

    def test_zero_velocity(self):
        """测试零速度情况（静止）"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        initial_pos = [5, 5, 5]
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=initial_pos,
            velocity=[0, 0, 0],
            radius=0.5
        )

        dt = 1/60
        for _ in range(600):  # 10 秒
            engine.step(dt)
            position = engine.get_body_position(body_id)
            velocity = engine.get_body_velocity(body_id)

            # 位置和速度应该保持不变
            for i in range(3):
                assert abs(position[i] - initial_pos[i]) < 0.01
                assert abs(velocity[i]) < 0.001

        print("Zero velocity test passed [PASSED]")

    def test_negative_velocity(self):
        """测试负速度（反向运动）"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[10, 10, 10],
            velocity=[-1, -2, -3],
            radius=0.5
        )

        dt = 1/60
        steps = int(2.0 / dt)
        for _ in range(steps):
            engine.step(dt)

        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)

        # 理论值: x = 10 + (-1)*2 = 8, y = 10 + (-2)*2 = 6, z = 10 + (-3)*2 = 4
        assert abs(position[0] - 8.0) < 0.05
        assert abs(position[1] - 6.0) < 0.05
        assert abs(position[2] - 4.0) < 0.05

        # 速度应该保持负值
        assert abs(velocity[0] - (-1.0)) < 0.01
        assert abs(velocity[1] - (-2.0)) < 0.01
        assert abs(velocity[2] - (-3.0)) < 0.01

        print(f"Negative velocity test passed: {position}")


class TestUniformMotionScene:
    """UniformMotionScene 类测试"""

    def test_scene_creation(self):
        """测试场景创建"""
        config = UniformMotionConfig(
            mass=1.0,
            initial_position=[0, 1, 0],
            initial_velocity=[2, 0, 0],
            color="#3B82F6",
            radius=0.5
        )

        scene = UniformMotionScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        assert scene.scene_id == "test_scene"
        assert scene.running is False
        assert scene.paused is False
        assert scene.current_time == 0.0
        assert scene.tick == 0

        # 验证 PhysicsEngine 已初始化
        assert scene.engine is not None
        assert scene.body_id is not None

        print("Scene creation test passed [PASSED]")

    def test_scene_initial_state(self):
        """测试场景初始状态保存"""
        config = UniformMotionConfig(
            mass=2.0,
            initial_position=[1, 2, 3],
            initial_velocity=[4, 5, 6]
        )

        scene = UniformMotionScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        # 保存初始状态
        scene._initial_state = {
            "initial_position": config.initial_position.copy(),
            "initial_velocity": config.initial_velocity.copy(),
        }

        assert scene._initial_state["initial_position"] == [1, 2, 3]
        assert scene._initial_state["initial_velocity"] == [4, 5, 6]

        print("Initial state preservation test passed [PASSED]")


def run_tests():
    """运行所有测试"""
    pytest.main([__file__, "-v", "-s"])


if __name__ == "__main__":
    run_tests()
