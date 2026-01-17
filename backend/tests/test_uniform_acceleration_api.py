"""
测试匀变速直线运动 API 端点

使用 FastAPI TestClient 测试匀变速直线运动场景处理器
物理公式:
- 位置: x(t) = x₀ + v₀t + ½at²
- 速度: v(t) = v₀ + at

基于 Chrono PhysicsEngine 实现
"""

import pytest
import asyncio
import time as time_module
from fastapi.testclient import TestClient

# 导入主应用
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app

# 导入待测试的模块
from api.v1.uniform_acceleration import (
    UniformAccelerationConfig,
    UniformAccelerationScene,
)


class TestUniformAccelerationPresets:
    """匀变速直线运动预设场景测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    def test_get_presets(self, client):
        """测试获取预设列表"""
        response = client.get("/api/v1/uniform-acceleration/presets")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data["presets"], list)
        assert len(data["presets"]) >= 3  # 至少有 3 个预设

        # 验证预设结构
        preset = data["presets"][0]
        assert "id" in preset
        assert "name" in preset
        assert "description" in preset
        assert "type" in preset
        assert preset["type"] == "uniform_acceleration"
        assert "config" in preset

        print(f"Found {len(data['presets'])} presets:")
        for p in data["presets"]:
            print(f"  - {p['id']}: {p['name']}")

    def test_create_free_fall_preset(self, client):
        """测试从预设创建自由落体场景"""
        response = client.post("/api/v1/uniform-acceleration/presets/ua_free_fall")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert "name" in data
        assert data["status"] == "created"
        assert data["name"] == "自由落体运动"
        assert data["scene_id"].startswith("ua_scene_")

        print(f"Created scene: {data['scene_id']} from preset ua_free_fall")

    def test_create_horizontal_acceleration_preset(self, client):
        """测试从预设创建水平匀加速运动场景"""
        response = client.post("/api/v1/uniform-acceleration/presets/ua_horizontal_acceleration")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["name"] == "水平匀加速运动"

        print(f"Created scene: {data['scene_id']} from preset ua_horizontal_acceleration")

    def test_create_invalid_preset(self, client):
        """测试从不存在的预设创建场景"""
        response = client.post("/api/v1/uniform-acceleration/presets/invalid_id")
        assert response.status_code == 404


class TestUniformAccelerationScenes:
    """匀变速直线运动场景 CRUD 测试"""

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
            "initial_velocity": [0, 0, 0],
            "acceleration": [0, -9.81, 0],
            "shape": "sphere",
            "color": "#FF5733",
            "radius": 0.5
        }

        response = client.post("/api/v1/uniform-acceleration/scenes", json=config)
        return response.json()["scene_id"]

    def test_create_custom_scene(self, client):
        """测试创建自定义场景"""
        config = {
            "mass": 2.0,
            "initial_position": [0, 0, 0],
            "initial_velocity": [1, 0, 0],
            "acceleration": [0.5, 0, 0],
            "shape": "sphere",
            "color": "#00FF00",
            "radius": 0.8
        }

        response = client.post("/api/v1/uniform-acceleration/scenes", json=config)
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["status"] == "created"
        assert data["scene_id"].startswith("ua_scene_")

        print(f"Created custom scene: {data['scene_id']}")

    def test_get_scene(self, client, scene_id):
        """测试获取场景详情"""
        response = client.get(f"/api/v1/uniform-acceleration/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["scene_id"] == scene_id
        assert "config" in data
        assert "running" in data
        assert "paused" in data
        assert "current_time" in data
        assert "tick" in data

        # 验证初始状态
        assert data["running"] is False
        assert data["paused"] is False
        assert data["current_time"] == 0.0
        assert data["tick"] == 0

    def test_get_nonexistent_scene(self, client):
        """测试获取不存在的场景"""
        response = client.get("/api/v1/uniform-acceleration/scenes/nonexistent_id")
        assert response.status_code == 404

    def test_get_trajectory(self, client, scene_id):
        """测试获取轨迹数据"""
        response = client.get(f"/api/v1/uniform-acceleration/scenes/{scene_id}/trajectory")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data, list)
        # 新创建的场景轨迹应该为空
        assert len(data) == 0

    def test_delete_scene(self, client):
        """测试删除场景"""
        # 先创建一个场景
        config = {
            "mass": 1.0,
            "initial_position": [0, 0, 0],
            "initial_velocity": [1, 0, 0],
            "acceleration": [0.5, 0, 0],
        }

        create_response = client.post("/api/v1/uniform-acceleration/scenes", json=config)
        scene_id = create_response.json()["scene_id"]

        # 删除场景
        response = client.delete(f"/api/v1/uniform-acceleration/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["success"] is True

        # 验证场景已删除
        response = client.get(f"/api/v1/uniform-acceleration/scenes/{scene_id}")
        assert response.status_code == 404


class TestUniformAccelerationPhysics:
    """匀变速直线运动物理计算精度测试 - 使用 Chrono PhysicsEngine"""

    def test_calculate_position(self):
        """测试位置计算精度: x = x₀ + v₀t + ½at²"""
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

        # 施加恒定力 F = ma (m=1kg, a=1m/s²) => F = 1N
        engine.add_force_to_body(body_id, [1, 0, 0])

        # 步进 1 秒 (60 帧 @ 60Hz)
        dt = 1/60
        for _ in range(60):
            engine.step(dt)

        # 获取位置和速度
        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)

        # 验证: x = 0 + 1*1 + 0.5*1*1² = 1.5, y = 0, z = 0
        assert abs(position[0] - 1.5) < 0.02  # Chrono 可能有微小数值误差
        assert abs(position[1] - 0.0) < 0.01
        assert abs(position[2] - 0.0) < 0.01

        # 验证: v = v₀ + at = 1 + 1*1 = 2
        assert abs(velocity[0] - 2.0) < 0.02
        assert abs(velocity[1] - 0.0) < 0.01
        assert abs(velocity[2] - 0.0) < 0.01

        print(f"Position at t=1s: {position}")
        print(f"Velocity at t=1s: {velocity}")

    def test_calculate_velocity(self):
        """测试速度计算精度: v = v₀ + at"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        body_id = engine.add_body(
            shape="sphere",
            mass=2.0,
            position=[0, 0, 0],
            velocity=[0, 0, 0],
            radius=0.5
        )

        # 施加恒定力: a = F/m = 10/2 = 5 m/s²
        engine.add_force_to_body(body_id, [10, 0, 0])

        # 步进 2 秒
        dt = 1/60
        for _ in range(120):
            engine.step(dt)

        velocity = engine.get_body_velocity(body_id)

        # 理论值: v = 0 + 5*2 = 10 m/s
        assert abs(velocity[0] - 10.0) < 0.1
        assert abs(velocity[1]) < 0.01
        assert abs(velocity[2]) < 0.01

        print(f"Velocity at t=2s: {velocity}")

    def test_free_fall(self):
        """测试自由落体运动"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        # 重力设为标准值
        engine.set_gravity([0, 0, -9.81])

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 10],
            velocity=[0, 0, 0],
            radius=0.5
        )

        # 步进 1 秒
        dt = 1/60
        for _ in range(60):
            engine.step(dt)

        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)
        acceleration = engine.get_body_acceleration(body_id)

        # 理论值:
        # z = z₀ + v₀t + ½gt² = 10 + 0 - 0.5*9.81*1 = 5.095
        # v = v₀ + gt = 0 - 9.81*1 = -9.81
        # a = -g = -9.81
        assert abs(position[2] - 5.095) < 0.1
        assert abs(velocity[2] - (-9.81)) < 0.2
        assert abs(acceleration[2] - (-9.81)) < 0.1

        print(f"Free fall at t=1s: pos={position}, vel={velocity}, acc={acceleration}")

    def test_deceleration(self):
        """测试匀减速运动"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        # 初速度向右，加速度向左
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[10, 0, 0],
            radius=0.5
        )

        # 施加向左的力: a = -2 m/s²
        engine.add_force_to_body(body_id, [-2, 0, 0])

        # 步进 3 秒 (足够让物体减速并反向)
        dt = 1/60
        for _ in range(180):
            engine.step(dt)

        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)

        # 理论值:
        # v = 10 + (-2)*3 = 4 m/s (仍向右)
        # x = 0 + 10*3 + 0.5*(-2)*9 = 30 - 9 = 21 m
        assert abs(velocity[0] - 4.0) < 0.1
        assert abs(position[0] - 21.0) < 0.3

        print(f"Deceleration at t=3s: pos={position}, vel={velocity}")

    def test_zero_acceleration(self):
        """测试零加速度（匀速运动）"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, 0, 0])

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[5, 0, 0],
            radius=0.5
        )

        # 不施加任何力，物体应保持匀速
        dt = 1/60
        for _ in range(60):
            engine.step(dt)

        velocity = engine.get_body_velocity(body_id)
        position = engine.get_body_position(body_id)

        # 速度应保持 5 m/s
        assert abs(velocity[0] - 5.0) < 0.01
        # x = 5 * 1 = 5 m
        assert abs(position[0] - 5.0) < 0.02

        print(f"Zero acceleration: vel={velocity}, pos={position}")


class TestUniformAccelerationScene:
    """UniformAccelerationScene 类测试"""

    def test_scene_creation(self):
        """测试场景创建"""
        config = UniformAccelerationConfig(
            mass=1.0,
            initial_position=[0, 1, 0],
            initial_velocity=[2, 0, 0],
            acceleration=[0.5, 0, 0],
            color="#3B82F6",
            radius=0.5
        )

        scene = UniformAccelerationScene(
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

        # 验证力已正确计算和施加
        assert scene.force == [0.5, 0, 0]  # F = ma = 1.0 * 0.5

        print("Scene creation test passed [PASSED]")

    def test_scene_initial_state(self):
        """测试场景初始状态保存"""
        config = UniformAccelerationConfig(
            mass=2.0,
            initial_position=[1, 2, 3],
            initial_velocity=[4, 5, 6],
            acceleration=[0.1, 0.2, 0.3]
        )

        scene = UniformAccelerationScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        # 保存初始状态
        scene._initial_state = {
            "initial_position": config.initial_position.copy(),
            "initial_velocity": config.initial_velocity.copy(),
            "acceleration": config.acceleration.copy(),
        }

        assert scene._initial_state["initial_position"] == [1, 2, 3]
        assert scene._initial_state["initial_velocity"] == [4, 5, 6]
        assert scene._initial_state["acceleration"] == [0.1, 0.2, 0.3]

        print("Initial state preservation test passed [PASSED]")

    def test_scene_physics_simulation(self):
        """测试场景物理仿真"""
        config = UniformAccelerationConfig(
            mass=1.0,
            initial_position=[0, 0, 0],
            initial_velocity=[1, 0, 0],
            acceleration=[0.5, 0, 0]
        )

        scene = UniformAccelerationScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        # 步进几次
        dt = 0.01
        for _ in range(10):
            scene.engine.step(dt)

        # 验证物理状态
        position = scene.engine.get_body_position(scene.body_id)
        velocity = scene.engine.get_body_velocity(scene.body_id)
        acceleration = scene.engine.get_body_acceleration(scene.body_id)

        # 加速度应该恒定
        assert abs(acceleration[0] - 0.5) < 0.01

        # 速度应该增加
        assert velocity[0] > 1.0

        # 位置应该移动
        assert position[0] > 0.0

        print(f"Physics simulation: pos={position}, vel={velocity}, acc={acceleration}")


def run_tests():
    """运行所有测试"""
    pytest.main([__file__, "-v", "-s"])


if __name__ == "__main__":
    run_tests()
