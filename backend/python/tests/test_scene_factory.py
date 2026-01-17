"""
SceneFactory 单元测试
"""

import pytest
import sys
from pathlib import Path

# 添加项目路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

try:
    from core.scene_factory import SceneFactory
    from core.physics_engine import PhysicsEngine
    CHRONO_AVAILABLE = True
except ImportError:
    CHRONO_AVAILABLE = False


@pytest.mark.skipif(not CHRONO_AVAILABLE, reason="Chrono 不可用")
class TestSceneFactory:
    """SceneFactory 测试类"""

    def test_create_uniform_motion(self):
        """测试创建匀速运动场景"""
        engine = SceneFactory.create_uniform_motion({
            "mass": 1.0,
            "velocity": [2.0, 0, 0],
            "position": [0, 0, 0],
        })

        assert isinstance(engine, PhysicsEngine)
        assert engine.get_body_count() == 2  # 1 个物体 + 1 个地面

    def test_create_accelerated_motion(self):
        """测试创建匀变速运动场景"""
        engine = SceneFactory.create_accelerated_motion({
            "mass": 1.0,
            "acceleration": [0, 0, -9.81],
            "velocity": [0, 0, 10],
        })

        assert isinstance(engine, PhysicsEngine)
        assert engine.get_body_count() >= 1

    def test_create_projectile_motion(self):
        """测试创建抛体运动场景"""
        engine = SceneFactory.create_projectile_motion({
            "mass": 1.0,
            "velocity": [10, 0, 15],
            "gravity": -9.81,
        })

        assert isinstance(engine, PhysicsEngine)
        # 应包含抛体和地面
        assert engine.get_body_count() >= 2

    def test_create_circular_motion(self):
        """测试创建圆周运动场景"""
        engine = SceneFactory.create_circular_motion({
            "mass": 1.0,
            "radius": 5.0,
            "angular_velocity": 2.0,
        })

        assert isinstance(engine, PhysicsEngine)
        assert engine.get_body_count() >= 1

    def test_create_harmonic_motion(self):
        """测试创建简谐运动场景"""
        engine = SceneFactory.create_harmonic_motion({
            "mass": 1.0,
            "amplitude": 2.0,
            "frequency": 1.0,
        })

        assert isinstance(engine, PhysicsEngine)
        assert engine.get_body_count() >= 1

    def test_create_free_fall(self):
        """测试创建自由落体场景"""
        engine = SceneFactory.create_free_fall({
            "mass": 1.0,
            "height": 10.0,
        })

        assert isinstance(engine, PhysicsEngine)
        # 应包含物体和地面
        assert engine.get_body_count() >= 2

    def test_create_collision(self):
        """测试创建碰撞场景"""
        engine = SceneFactory.create_collision({
            "mass1": 1.0,
            "mass2": 2.0,
        })

        assert isinstance(engine, PhysicsEngine)
        # 应包含两个物体
        assert engine.get_body_count() >= 2

    def test_create_invalid_scene_type(self):
        """测试创建无效场景类型"""
        with pytest.raises(ValueError, match="未知场景类型"):
            SceneFactory.create("invalid_type", {})

    def test_uniform_motion_simulation(self):
        """测试匀速运动仿真"""
        engine = SceneFactory.create_uniform_motion({
            "mass": 1.0,
            "velocity": [1.0, 0, 0],
            "position": [0, 0, 0],
        })

        # 执行 100 步
        for _ in range(100):
            engine.step(0.01)

        state = engine.get_state()
        obj = state["objects"][0]

        # 匀速运动: 1 秒后应移动 1 米
        assert obj["position"][0] == pytest.approx(1.0, abs=0.01)

    def test_free_fall_simulation(self):
        """测试自由落体仿真"""
        engine = SceneFactory.create_free_fall({
            "mass": 1.0,
            "height": 10.0,
        })

        # 执行 100 步
        for _ in range(100):
            engine.step(0.01)

        state = engine.get_state()
        obj = state["objects"][0]

        # 自由落体: h = 0.5 * g * t^2 = 0.5 * 9.81 * 1^2 ≈ 4.9m
        # 初始高度 10m, 1秒后约 5.1m
        assert obj["position"][2] < 10
        assert obj["position"][2] > 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
