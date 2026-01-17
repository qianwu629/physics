"""
测试碰撞检测 API 端点

使用 FastAPI TestClient 测试碰撞检测场景处理器
物理公式:
- 动量守恒: m₁v₁ + m₂v₂ = m₁v₁' + m₂v₂'
- 恢复系数: e = -(v₁' - v₂')/(v₁ - v₂)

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
from api.v1.collision import (
    CollisionConfig,
    CollisionScene,
    scenes,
)


class TestCollisionPresets:
    """碰撞检测预设场景测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    def test_create_elastic_collision_scene(self, client):
        """测试创建完全弹性碰撞场景 (e=1)"""
        response = client.post("/api/v1/scenes/collision/elastic")
        assert response.status_code == 200

        data = response.json()
        assert "id" in data
        assert "name" in data
        assert data["name"] == "完全弹性碰撞"
        assert data["category"] == "mechanics"
        assert "动量守恒 + 动能守恒" in data["description"]

        print(f"Created elastic collision scene: {data['id']}")

    def test_create_inelastic_collision_scene(self, client):
        """测试创建非弹性碰撞场景 (0<e<1)"""
        response = client.post("/api/v1/scenes/collision/inelastic")
        assert response.status_code == 200

        data = response.json()
        assert "id" in data
        assert data["name"] == "非弹性碰撞"
        assert data["category"] == "mechanics"
        assert "动量守恒 + 能量损失" in data["description"]

        print(f"Created inelastic collision scene: {data['id']}")

    def test_create_perfectly_inelastic_collision_scene(self, client):
        """测试创建完全非弹性碰撞场景 (e=0)"""
        response = client.post("/api/v1/scenes/collision/perfectly_inelastic")
        assert response.status_code == 200

        data = response.json()
        assert "id" in data
        assert data["name"] == "完全非弹性碰撞"
        assert data["category"] == "mechanics"
        assert "动量守恒 + 最大能量损失" in data["description"]

        print(f"Created perfectly inelastic collision scene: {data['id']}")


class TestCollisionSimulation:
    """碰撞检测仿真控制测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    @pytest.fixture
    def scene_id(self, client):
        """创建测试场景"""
        response = client.post("/api/v1/scenes/collision/elastic")
        assert response.status_code == 200
        data = response.json()
        return data["id"]

    def test_start_simulation(self, client, scene_id):
        """测试启动仿真"""
        response = client.post(f"/api/v1/simulations/{scene_id}/start")
        assert response.status_code == 200

        data = response.json()
        assert "message" in data
        assert "started" in data["message"].lower()

        print(f"Started simulation: {scene_id}")

    def test_pause_simulation(self, client, scene_id):
        """测试暂停仿真"""
        # 先启动
        client.post(f"/api/v1/simulations/{scene_id}/start")

        # 暂停
        response = client.post(f"/api/v1/simulations/{scene_id}/pause")
        assert response.status_code == 200

        data = response.json()
        assert "message" in data

        print(f"Paused simulation: {scene_id}")

    def test_reset_simulation(self, client, scene_id):
        """测试重置仿真"""
        # 先启动
        client.post(f"/api/v1/simulations/{scene_id}/start")

        # 重置
        response = client.post(f"/api/v1/simulations/{scene_id}/reset")
        assert response.status_code == 200

        data = response.json()
        assert "message" in data

        print(f"Reset simulation: {scene_id}")

    def test_simulation_not_found(self, client):
        """测试不存在的仿真"""
        response = client.post("/api/v1/simulations/invalid_scene_id/start")
        assert response.status_code == 404


class TestCollisionPhysics:
    """碰撞检测物理验证测试"""

    def test_elastic_collision_momentum_conservation(self):
        """测试完全弹性碰撞的动量守恒"""
        config = CollisionConfig(
            mass1=1.0,
            pos1=[-2, 0, 0],
            vel1=[2, 0, 0],
            mass2=1.0,
            pos2=[2, 0, 0],
            vel2=[-2, 0, 0],
            restitution=1.0,
        )

        scene = CollisionScene(
            scene_id="test_elastic",
            config=config,
            created_at=time_module.time()
        )

        # 初始动量
        p_initial = (
            config.mass1 * config.vel1[0] +
            config.mass2 * config.vel2[0]
        )

        # 运行仿真直到碰撞后
        for _ in range(300):
            state = scene.engine.step(0.01)
            # 检查是否发生了碰撞（物体接近）
            body1_pos = scene.engine.get_body_position(scene.body1_id)
            body2_pos = scene.engine.get_body_position(scene.body2_id)
            distance = abs(body1_pos[0] - body2_pos[0])

            if distance < 1.0:  # 碰撞后
                body1_vel = scene.engine.get_body_velocity(scene.body1_id)
                body2_vel = scene.engine.get_body_velocity(scene.body2_id)

                # 碰撞后动量
                p_final = (
                    config.mass1 * body1_vel[0] +
                    config.mass2 * body2_vel[0]
                )

                # 验证动量守恒（允许 1% 误差）
                assert abs(p_final - p_initial) / abs(p_initial) < 0.01
                print(f"Elastic collision momentum conservation: {p_initial:.3f} -> {p_final:.3f}")
                break

    def test_perfectly_inelastic_collision_stick(self):
        """测试完全非弹性碰撞后物体粘合"""
        config = CollisionConfig(
            mass1=1.0,
            pos1=[-2, 0, 0],
            vel1=[2, 0, 0],
            mass2=1.0,
            pos2=[2, 0, 0],
            vel2=[-2, 0, 0],
            restitution=0.0,
        )

        scene = CollisionScene(
            scene_id="test_perfectly_inelastic",
            config=config,
            created_at=time_module.time()
        )

        # 运行仿真直到碰撞后
        for _ in range(300):
            state = scene.engine.step(0.01)

            body1_pos = scene.engine.get_body_position(scene.body1_id)
            body2_pos = scene.engine.get_body_position(scene.body2_id)
            body1_vel = scene.engine.get_body_velocity(scene.body1_id)
            body2_vel = scene.engine.get_body_velocity(scene.body2_id)

            # 碰撞后速度应该相同（粘合在一起）
            if abs(body1_pos[0] - body2_pos[0]) < 1.1:
                # 验证速度相同
                assert abs(body1_vel[0] - body2_vel[0]) < 0.01
                print(f"Perfectly inelastic: bodies stuck with v={body1_vel[0]:.3f}")
                break

    def test_inelastic_collision_energy_loss(self):
        """测试非弹性碰撞的能量损失"""
        config = CollisionConfig(
            mass1=2.0,
            pos1=[-2, 0, 0],
            vel1=[3, 0, 0],
            mass2=1.0,
            pos2=[2, 0, 0],
            vel2=[-1, 0, 0],
            restitution=0.5,
        )

        scene = CollisionScene(
            scene_id="test_inelastic",
            config=config,
            created_at=time_module.time()
        )

        # 初始动能
        ek_initial = (
            0.5 * config.mass1 * config.vel1[0]**2 +
            0.5 * config.mass2 * config.vel2[0]**2
        )

        # 运行仿真直到碰撞后
        for _ in range(300):
            state = scene.engine.step(0.01)

            body1_pos = scene.engine.get_body_position(scene.body1_id)
            body2_pos = scene.engine.get_body_position(scene.body2_id)

            if abs(body1_pos[0] - body2_pos[0]) < 1.1:
                body1_vel = scene.engine.get_body_velocity(scene.body1_id)
                body2_vel = scene.engine.get_body_velocity(scene.body2_id)

                # 碰撞后动能
                ek_final = (
                    0.5 * config.mass1 * body1_vel[0]**2 +
                    0.5 * config.mass2 * body2_vel[0]**2
                )

                # 非弹性碰撞应该有能量损失
                assert ek_final < ek_initial

                # 计算能量损失
                energy_loss = (ek_initial - ek_final) / ek_initial
                print(f"Inelastic collision energy loss: {energy_loss*100:.1f}%")
                assert energy_loss > 0
                break


class TestCollisionConfig:
    """碰撞配置测试"""

    def test_config_validation(self):
        """测试配置验证"""
        # 有效配置
        config = CollisionConfig(
            mass1=1.0,
            mass2=2.0,
            restitution=0.5,
        )
        assert config.restitution == 0.5

        # 测试恢复系数边界
        with pytest.raises(Exception):
            CollisionConfig(restitution=1.5)  # > 1.0 应该失败

        with pytest.raises(Exception):
            CollisionConfig(restitution=-0.1)  # < 0 应该失败

    def test_different_masses(self):
        """测试不同质量比"""
        # 相同质量
        config1 = CollisionConfig(mass1=1.0, mass2=1.0)
        assert config1.mass1 == config1.mass2

        # 不同质量
        config2 = CollisionConfig(mass1=2.0, mass2=1.0)
        assert config2.mass1 == 2 * config2.mass2

    def test_initial_positions(self):
        """测试初始位置设置"""
        config = CollisionConfig(
            pos1=[-5, 0, 0],
            pos2=[5, 0, 0],
        )
        assert config.pos1[0] < 0
        assert config.pos2[0] > 0
        assert config.pos1[1] == config.pos2[1] == 0  # 同一水平线


class TestCollisionScene:
    """碰撞场景生命周期测试"""

    def test_scene_creation_and_removal(self):
        """测试场景创建和移除"""
        config = CollisionConfig()
        scene = CollisionScene(
            scene_id="test_lifecycle",
            config=config,
            created_at=time_module.time()
        )

        assert scene.scene_id == "test_lifecycle"
        assert scene.body1_id in scene.engine.bodies
        assert scene.body2_id in scene.engine.bodies

        # 移除物体
        scene.engine.remove_body(scene.body1_id)
        assert scene.body1_id not in scene.engine.bodies

    def test_scene_reset(self):
        """测试场景重置"""
        config = CollisionConfig()
        scene = CollisionScene(
            scene_id="test_reset",
            config=config,
            created_at=time_module.time()
        )

        # 运行一段时间
        for _ in range(100):
            scene.engine.step(0.01)

        time_before_reset = scene.engine.get_simulation_time()

        # 重置
        scene.engine.reset()

        # 验证时间归零
        assert scene.engine.get_simulation_time() == 0.0
        assert scene.engine.get_tick_count() == 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
