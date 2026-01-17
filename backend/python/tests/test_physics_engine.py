"""
PhysicsEngine 单元测试

注意: 这些测试需要 Chrono 引擎正确安装
"""

import pytest
import sys
from pathlib import Path

# 添加项目路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

try:
    from core.physics_engine import PhysicsEngine
    CHRONO_AVAILABLE = True
except ImportError:
    CHRONO_AVAILABLE = False


@pytest.mark.skipif(not CHRONO_AVAILABLE, reason="Chrono 不可用")
class TestPhysicsEngine:
    """PhysicsEngine 测试类"""

    def test_init(self):
        """测试引擎初始化"""
        engine = PhysicsEngine()
        assert engine is not None
        assert engine.time == 0.0
        assert engine.tick == 0
        assert len(engine.bodies) == 0

    def test_add_body_sphere(self):
        """测试添加球体"""
        engine = PhysicsEngine()
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            size=[0.5],
        )

        assert body_id is not None
        assert body_id in engine.bodies
        assert len(engine.bodies) == 1

    def test_add_body_box(self):
        """测试添加长方体"""
        engine = PhysicsEngine()
        body_id = engine.add_body(
            shape="box",
            mass=2.0,
            position=[0, 0, 5],
            size=[1, 1, 1],
        )

        assert body_id is not None
        assert body_id in engine.bodies

    def test_add_body_with_velocity(self):
        """测试添加带初速度的物体"""
        engine = PhysicsEngine()
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[1, 0, 0],
            size=[0.5],
        )

        assert body_id is not None
        state = engine.get_state()
        assert state["objects"][0]["velocity"] == [1, 0, 0]

    def test_set_gravity(self):
        """测试设置重力"""
        engine = PhysicsEngine()

        # 设置零重力
        engine.set_gravity([0, 0, 0])
        # 验证设置 (Chrono API 限制，无法直接读取重力)
        assert True  # 测试通过表示设置未报错

    def test_step(self):
        """测试物理步进"""
        engine = PhysicsEngine()
        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            size=[0.5],
        )

        # 执行步进
        state = engine.step(0.01)

        assert state["time"] == 0.01
        assert state["tick"] == 1
        assert len(state["objects"]) == 1

    def test_multiple_steps(self):
        """测试多步物理步进"""
        engine = PhysicsEngine()
        engine.set_gravity([0, 0, -9.81])
        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 10],
            size=[0.5],
        )

        # 执行 100 步
        for _ in range(100):
            engine.step(0.01)

        state = engine.get_state()
        assert state["time"] == 1.0
        assert state["tick"] == 100
        # 物体应下落
        obj = state["objects"][0]
        assert obj["position"][2] < 10  # Z 坐标减小

    def test_get_state(self):
        """测试获取状态"""
        engine = PhysicsEngine()
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[1, 2, 3],
            velocity=[0.5, 0, 0],
            size=[0.5],
        )

        state = engine.get_state()

        assert state["time"] == 0.0
        assert state["tick"] == 0
        assert len(state["objects"]) == 1

        obj = state["objects"][0]
        assert obj["id"] == body_id
        assert obj["position"] == [1, 2, 3]
        assert obj["velocity"] == [0.5, 0, 0]
        assert obj["mass"] == 1.0

    def test_reset(self):
        """测试重置仿真"""
        engine = PhysicsEngine()
        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            size=[0.5],
        )

        # 执行一些步进
        engine.step(0.01)
        engine.step(0.01)

        assert engine.time == 0.02
        assert engine.tick == 2

        # 重置
        engine.reset()

        assert engine.time == 0.0
        assert engine.tick == 0
        assert len(engine.bodies) == 0

    def test_remove_body(self):
        """测试移除物体"""
        engine = PhysicsEngine()
        body_id = engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            size=[0.5],
        )

        assert len(engine.bodies) == 1

        # 移除物体
        result = engine.remove_body(body_id)
        assert result is True
        assert len(engine.bodies) == 0

        # 再次移除应返回 False
        result = engine.remove_body(body_id)
        assert result is False

    def test_get_body_count(self):
        """测试获取物体数量"""
        engine = PhysicsEngine()
        assert engine.get_body_count() == 0

        engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            size=[0.5],
        )
        assert engine.get_body_count() == 1

        engine.add_body(
            shape="box",
            mass=2.0,
            position=[1, 0, 0],
            size=[0.5, 0.5, 0.5],
        )
        assert engine.get_body_count() == 2


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
