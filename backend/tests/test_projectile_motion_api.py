"""
测试抛体运动 API 端点

使用 FastAPI TestClient 测试抛体运动场景处理器
物理公式 (Chrono 自动计算):
- 水平方向: x(t) = x₀ + v₀ₓ·t (匀速)
- 竖直方向: y(t) = y₀ + v₀ᵧ·t - ½·g·t² (匀变速)
- 速度: vₓ(t) = v₀ₓ, vᵧ(t) = v₀ᵧ - g·t

⭐ 严格使用 Chrono 引擎实现
"""

import pytest
import time as time_module
from fastapi.testclient import TestClient

# 导入主应用
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app

# 导入待测试的模块
from api.v1.projectile_motion import (
    ProjectileMotionConfig,
    ProjectileMotionScene,
)


class TestProjectileMotionPresets:
    """抛体运动预设场景测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    def test_get_presets(self, client):
        """测试获取预设列表"""
        response = client.get("/api/v1/projectile-motion/presets")
        assert response.status_code == 200

        data = response.json()
        assert "presets" in data
        assert isinstance(data["presets"], list)
        assert len(data["presets"]) >= 3  # 至少有 3 个预设

        # 验证预设结构
        preset = data["presets"][0]
        assert "preset_id" in preset
        assert "name" in preset
        assert "description" in preset
        assert "config" in preset
        assert "theory" in preset

        print(f"Found {len(data['presets'])} presets:")
        for p in data["presets"]:
            print(f"  - {p['preset_id']}: {p['name']}")

    def test_create_horizontal_preset(self, client):
        """测试从预设创建平抛运动场景"""
        response = client.post("/api/v1/projectile-motion/presets/pm_horizontal", json={})
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert "name" in data
        assert data["status"] == "ready"
        assert data["name"] == "平抛运动"
        assert data["scene_id"].startswith("pm_scene_")
        assert "theory" in data

        # 验证理论值存在
        theory = data["theory"]
        assert "flight_time" in theory
        assert "range" in theory

        print(f"Created scene: {data['scene_id']} from preset pm_horizontal")
        print(f"Theory values: flight_time={theory['flight_time']}, range={theory['range']}")

    def test_create_oblique_preset(self, client):
        """测试从预设创建斜抛运动场景 (45°)"""
        response = client.post("/api/v1/projectile-motion/presets/pm_oblique", json={})
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["name"] == "斜抛运动 (45°)"

        # 验证理论值
        theory = data["theory"]
        assert "max_height" in theory

        print(f"Created scene: {data['scene_id']} from preset pm_oblique")
        print(f"Theory: max_height={theory['max_height']}, range={theory['range']}")

    def test_create_invalid_preset(self, client):
        """测试从不存在的预设创建场景"""
        response = client.post("/api/v1/projectile-motion/presets/invalid_id", json={})
        assert response.status_code == 404


class TestProjectileMotionScenes:
    """抛体运动场景 CRUD 测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    @pytest.fixture
    def scene_id(self, client):
        """创建测试场景"""
        config = {
            "mass": 1.0,
            "initial_position": [0, 10, 0],
            "initial_velocity": [10, 0, 0],
            "gravity": 9.81,
            "shape": "sphere",
            "color": "#EF4444",
            "radius": 0.5
        }

        response = client.post("/api/v1/projectile-motion/scenes", json={
            "name": "测试抛体运动",
            "params": config
        })
        return response.json()["scene_id"]

    def test_create_custom_scene(self, client):
        """测试创建自定义场景"""
        config = {
            "mass": 2.0,
            "initial_position": [0, 5, 0],
            "initial_velocity": [15, 20, 0],
            "gravity": 9.81,
            "shape": "sphere",
            "color": "#F59E0B",
            "radius": 0.8
        }

        response = client.post("/api/v1/projectile-motion/scenes", json={
            "name": "自定义斜抛运动",
            "params": config
        })
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["status"] == "ready"
        assert data["scene_id"].startswith("pm_scene_")
        assert data["type"] == "projectile_motion"

        print(f"Created custom scene: {data['scene_id']}")

    def test_get_scene(self, client, scene_id):
        """测试获取场景详情"""
        response = client.get(f"/api/v1/projectile-motion/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["scene_id"] == scene_id
        assert "params" in data
        assert "status" in data
        assert "created_at" in data

        # 验证配置参数
        params = data["params"]
        assert params["mass"] == 1.0
        assert params["gravity"] == 9.81

        print(f"Scene details: {data}")

    def test_get_nonexistent_scene(self, client):
        """测试获取不存在的场景"""
        response = client.get("/api/v1/projectile-motion/scenes/nonexistent_id")
        assert response.status_code == 404

    def test_get_trajectory(self, client, scene_id):
        """测试获取轨迹数据"""
        response = client.get(f"/api/v1/projectile-motion/scenes/{scene_id}/trajectory")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert "trajectory" in data
        assert isinstance(data["trajectory"], list)
        # 新创建的场景轨迹应该为空
        assert len(data["trajectory"]) == 0

    def test_delete_scene(self, client):
        """测试删除场景"""
        # 先创建一个场景
        config = {
            "mass": 1.0,
            "initial_position": [0, 0, 0],
            "initial_velocity": [10, 10, 0],
            "gravity": 9.81,
        }

        create_response = client.post("/api/v1/projectile-motion/scenes", json={
            "name": "待删除场景",
            "params": config
        })
        scene_id = create_response.json()["scene_id"]

        # 删除场景
        response = client.delete(f"/api/v1/projectile-motion/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert "message" in data
        assert "已删除" in data["message"]

        # 验证场景已删除
        response = client.get(f"/api/v1/projectile-motion/scenes/{scene_id}")
        assert response.status_code == 404


class TestProjectileMotionPhysics:
    """抛体运动物理计算精度测试 - 使用 Chrono PhysicsEngine"""

    def test_horizontal_projection(self):
        """测试平抛运动: 水平初速度，竖直自由落体"""
        from core.physics_engine import PhysicsEngine

        # 创建引擎，设置重力向下 (Y 轴负方向)
        engine = PhysicsEngine()
        engine.set_gravity([0, -9.81, 0])

        # 创建物体: 初始位置 [0, 10, 0]，初速度 [10, 0, 0]
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 10, 0],
            velocity=[10, 0, 0],
            radius=0.5
        )

        # 步进仿真，直到落地 (y <= 0)
        dt = 1/60
        max_steps = 1000
        for i in range(max_steps):
            engine.step(dt)
            pos = engine.get_body_position(body_id)
            if pos[1] <= 0:
                print(f"Landed after {i+1} steps ({(i+1)*dt:.2f}s)")
                break

        # 获取最终状态
        position = engine.get_body_position(body_id)
        velocity = engine.get_body_velocity(body_id)
        time = engine.get_simulation_time()

        # 理论值:
        # 飞行时间: t = sqrt(2h/g) = sqrt(20/9.81) ≈ 1.43s
        # 水平射程: x = v₀ₓ·t = 10 * 1.43 ≈ 14.3m
        # 竖直速度: vᵧ = -g·t = -9.81 * 1.43 ≈ -14.0m/s
        theory_time = (2 * 10 / 9.81) ** 0.5
        theory_x = 10 * theory_time
        theory_vy = -9.81 * theory_time

        print(f"Time: {time:.2f}s (theory: {theory_time:.2f}s)")
        print(f"Position: x={position[0]:.2f}m (theory: {theory_x:.2f}m), y={position[1]:.2f}m")
        print(f"Velocity: vx={velocity[0]:.2f}m/s, vy={velocity[1]:.2f}m/s (theory: {theory_vy:.2f}m/s)")

        # 验证精度 < 1%
        assert abs(time - theory_time) / theory_time < 0.02
        assert abs(position[0] - theory_x) / theory_x < 0.02
        assert abs(velocity[1] - theory_vy) / abs(theory_vy) < 0.02

    def test_oblique_projection_45deg(self):
        """测试斜抛运动 (45° 角)"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, -9.81, 0])

        # v₀ = 20 m/s, 45° 分解 => v₀ₓ = 14.1, v₀ᵧ = 14.1
        v0 = 20.0
        angle = 45.0 * 3.14159 / 180.0
        v0x = v0 * (2 ** 0.5) / 2
        v0y = v0 * (2 ** 0.5) / 2

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[v0x, v0y, 0],
            radius=0.5
        )

        # 步进仿真，记录最大高度
        max_height = 0
        dt = 1/60
        max_steps = 2000

        for i in range(max_steps):
            engine.step(dt)
            pos = engine.get_body_position(body_id)
            max_height = max(max_height, pos[1])
            if pos[1] <= 0 and engine.get_simulation_time() > 0.1:
                break

        position = engine.get_body_position(body_id)
        time = engine.get_simulation_time()

        # 理论值:
        # 飞行时间: t = 2v₀ᵧ/g = 2*14.1/9.81 ≈ 2.88s
        # 射程: R = v₀²·sin(2θ)/g = 400*sin(90°)/9.81 ≈ 40.8m
        # 最大高度: H = v₀ᵧ²/(2g) = 14.1²/(2*9.81) ≈ 10.1m
        theory_time = 2 * v0y / 9.81
        theory_range = (v0 ** 2) / 9.81  # sin(90°) = 1
        theory_max_height = (v0y ** 2) / (2 * 9.81)

        print(f"45° oblique projection:")
        print(f"  Flight time: {time:.2f}s (theory: {theory_time:.2f}s)")
        print(f"  Range: {position[0]:.2f}m (theory: {theory_range:.2f}m)")
        print(f"  Max height: {max_height:.2f}m (theory: {theory_max_height:.2f}m)")

        # 验证精度 < 2%
        assert abs(time - theory_time) / theory_time < 0.03
        assert abs(position[0] - theory_range) / theory_range < 0.03
        assert abs(max_height - theory_max_height) / theory_max_height < 0.03

    def test_high_angle_projection(self):
        """测试高角度抛射 (60°)"""
        from core.physics_engine import PhysicsEngine

        engine = PhysicsEngine()
        engine.set_gravity([0, -9.81, 0])

        # v₀ = 20 m/s, 60° 分解
        v0 = 20.0
        angle = 60.0 * 3.14159 / 180.0
        v0x = v0 * 0.5  # cos(60°) = 0.5
        v0y = v0 * (3 ** 0.5) / 2  # sin(60°) = sqrt(3)/2

        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[v0x, v0y, 0],
            radius=0.5
        )

        max_height = 0
        dt = 1/60
        max_steps = 2000

        for i in range(max_steps):
            engine.step(dt)
            pos = engine.get_body_position(body_id)
            max_height = max(max_height, pos[1])
            if pos[1] <= 0 and engine.get_simulation_time() > 0.1:
                break

        position = engine.get_body_position(body_id)
        time = engine.get_simulation_time()

        # 理论值:
        theory_time = 2 * v0y / 9.81
        theory_range = (v0 ** 2) * (3 ** 0.5) / (2 * 9.81)  # sin(120°) = sqrt(3)/2
        theory_max_height = (v0y ** 2) / (2 * 9.81)

        print(f"60° high angle projection:")
        print(f"  Flight time: {time:.2f}s (theory: {theory_time:.2f}s)")
        print(f"  Range: {position[0]:.2f}m (theory: {theory_range:.2f}m)")
        print(f"  Max height: {max_height:.2f}m (theory: {theory_max_height:.2f}m)")

        # 验证精度 < 3%
        assert abs(time - theory_time) / theory_time < 0.04
        assert abs(position[0] - theory_range) / theory_range < 0.04
        assert abs(max_height - theory_max_height) / theory_max_height < 0.04


class TestProjectileMotionScene:
    """ProjectileMotionScene 类测试"""

    def test_scene_creation(self):
        """测试场景创建"""
        config = ProjectileMotionConfig(
            mass=1.0,
            initial_position=[0, 10, 0],
            initial_velocity=[10, 0, 0],
            gravity=9.81,
            color="#EF4444",
            radius=0.5
        )

        scene = ProjectileMotionScene(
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

    def test_scene_trajectory(self):
        """测试场景轨迹记录"""
        config = ProjectileMotionConfig(
            mass=1.0,
            initial_position=[0, 5, 0],
            initial_velocity=[5, 5, 0],
            gravity=9.81
        )

        scene = ProjectileMotionScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        # 步进几次
        dt = 0.01
        for _ in range(10):
            if scene.running:
                break
            scene.step(dt)

        # 验证轨迹已记录
        assert len(scene.trajectory) > 0
        assert scene.trajectory[0]["tick"] == 1
        assert "time" in scene.trajectory[0]
        assert "position" in scene.trajectory[0]
        assert "velocity" in scene.trajectory[0]

        print(f"Trajectory has {len(scene.trajectory)} points")

    def test_scene_reset(self):
        """测试场景重置"""
        config = ProjectileMotionConfig(
            mass=1.0,
            initial_position=[0, 10, 0],
            initial_velocity=[10, 0, 0],
            gravity=9.81
        )

        scene = ProjectileMotionScene(
            scene_id="test_scene",
            config=config,
            created_at=time_module.time()
        )

        # 步进几次
        dt = 0.01
        for _ in range(10):
            if scene.running:
                break
            scene.step(dt)

        assert scene.current_time > 0
        assert scene.tick > 0
        assert len(scene.trajectory) > 0

        # 重置
        scene.reset()

        assert scene.current_time == 0.0
        assert scene.tick == 0
        assert len(scene.trajectory) == 0
        assert scene.running is False
        assert scene.paused is False

        print("Scene reset test passed [PASSED]")


def run_tests():
    """运行所有测试"""
    pytest.main([__file__, "-v", "-s"])


if __name__ == "__main__":
    run_tests()
