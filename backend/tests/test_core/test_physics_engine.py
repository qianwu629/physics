"""
PhysicsEngine 单元测试

测试物理引擎封装的核心功能
"""

import sys
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

import pytest
from core.physics_engine import PhysicsEngine


class TestPhysicsEngine:
    """PhysicsEngine 测试类"""

    def setup_method(self):
        """每个测试前的设置"""
        self.engine = PhysicsEngine()

    def teardown_method(self):
        """每个测试后的清理"""
        self.engine.reset()

    def test_initialization(self):
        """测试引擎初始化"""
        assert self.engine is not None
        assert self.engine.time == 0.0
        assert self.engine.tick == 0
        assert self.engine.get_body_count() == 0

    def test_add_body_sphere(self):
        """测试添加球体"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[1, 0, 0],
            radius=0.5
        )

        assert body_id in self.engine.bodies
        assert self.engine.get_body_count() == 1

    def test_add_body_box(self):
        """测试添加盒子"""
        body_id = self.engine.add_body(
            shape="box",
            mass=2.0,
            position=[0, 0, 3],
            size=[1, 1, 1]
        )

        assert body_id in self.engine.bodies
        assert self.engine.get_body_count() == 1

    def test_add_body_invalid_shape(self):
        """测试添加不支持的形状"""
        with pytest.raises(ValueError, match="不支持的形状"):
            self.engine.add_body(
                shape="invalid_shape",
                mass=1.0,
                position=[0, 0, 0]
            )

    def test_add_body_with_velocity(self):
        """测试添加带初速度的物体"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[2, 0, 0]
        )

        vel = self.engine.get_body_velocity(body_id)
        assert vel[0] == pytest.approx(2)

    def test_add_body_with_rotation(self):
        """测试添加带旋转的物体"""
        body_id = self.engine.add_body(
            shape="box",
            mass=1.0,
            position=[0, 0, 0],
            rotation=[0, 0, 0, 1]  # [x, y, z, w]
        )

        info = self.engine.get_body_info(body_id)
        assert info["rotation"] == [0, 0, 0, 1]

    def test_step_simulation(self):
        """测试仿真步进"""
        self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5],
            velocity=[1, 0, 0]
        )

        state = self.engine.step(0.01)

        assert state["tick"] == 1
        assert state["time"] == pytest.approx(0.01)
        assert len(state["objects"]) == 1

    def test_get_state(self):
        """测试获取状态"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5]
        )

        state = self.engine.get_state()

        assert state["tick"] == 0
        assert state["time"] == 0.0
        assert len(state["objects"]) == 1
        assert state["objects"][0]["id"] == body_id

    def test_get_body_position(self):
        """测试获取物体位置"""
        self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[1, 2, 3]
        )

        pos = self.engine.get_body_position(list(self.engine.bodies.keys())[0])

        assert pos[0] == pytest.approx(1)
        assert pos[1] == pytest.approx(2)
        assert pos[2] == pytest.approx(3)

    def test_get_body_velocity(self):
        """测试获取物体速度"""
        self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0],
            velocity=[5, 3, 1]
        )

        vel = self.engine.get_body_velocity(list(self.engine.bodies.keys())[0])

        assert vel[0] == pytest.approx(5)
        assert vel[1] == pytest.approx(3)
        assert vel[2] == pytest.approx(1)

    def test_get_body_acceleration(self):
        """测试获取物体加速度"""
        self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5]
        )

        acc = self.engine.get_body_acceleration(list(self.engine.bodies.keys())[0])

        # 重力加速度应该是 [0, 0, -9.81]
        assert acc[0] == pytest.approx(0)
        assert acc[1] == pytest.approx(0)
        assert acc[2] == pytest.approx(-9.81)

    def test_set_body_velocity(self):
        """测试设置物体速度"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0]
        )

        self.engine.set_body_velocity(body_id, [10, 20, 30])

        vel = self.engine.get_body_velocity(body_id)
        assert vel[0] == pytest.approx(10)
        assert vel[1] == pytest.approx(20)
        assert vel[2] == pytest.approx(30)

    def test_set_body_position(self):
        """测试设置物体位置"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0]
        )

        self.engine.set_body_position(body_id, [5, 10, 15])

        pos = self.engine.get_body_position(body_id)
        assert pos[0] == pytest.approx(5)
        assert pos[1] == pytest.approx(10)
        assert pos[2] == pytest.approx(15)

    def test_add_force(self):
        """测试施加持续力"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0]
        )

        # 施加向上的持续力（用于匀变速运动）
        self.engine.add_force_to_body(body_id, [0, 0, 20])

        # 步进后检查加速度
        self.engine.step(0.01)
        acc = self.engine.get_body_acceleration(body_id)

        # 加速度应该 = 力/质量 - 重力 = 20 - 9.81 = 10.19
        assert acc[2] == pytest.approx(10.19)

    def test_set_gravity(self):
        """测试设置重力"""
        self.engine.set_gravity([0, 0, -5])

        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 5]
        )

        acc = self.engine.get_body_acceleration(body_id)
        assert acc[2] == pytest.approx(-5)

    def test_remove_body(self):
        """测试移除物体"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0]
        )

        assert self.engine.get_body_count() == 1

        self.engine.remove_body(body_id)

        assert self.engine.get_body_count() == 0

    def test_remove_nonexistent_body(self):
        """测试移除不存在的物体"""
        with pytest.raises(ValueError, match="不存在"):
            self.engine.remove_body("nonexistent_id")

    def test_get_body_info(self):
        """测试获取物体信息"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=2.5,
            position=[1, 2, 3],
            velocity=[4, 5, 6]
        )

        info = self.engine.get_body_info(body_id)

        assert info["id"] == body_id
        assert info["mass"] == pytest.approx(2.5)
        assert info["position"] == [1, 2, 3]
        assert info["velocity"] == [4, 5, 6]
        assert "acceleration" in info

    def test_get_body_info_nonexistent(self):
        """测试获取不存在物体的信息"""
        with pytest.raises(ValueError, match="不存在"):
            self.engine.get_body_info("nonexistent_id")

    def test_reset(self):
        """测试重置仿真"""
        self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 0]
        )
        self.engine.step(0.01)

        assert self.engine.get_body_count() == 1
        assert self.engine.time == 0.01
        assert self.engine.tick == 1

        self.engine.reset()

        assert self.engine.get_body_count() == 0
        assert self.engine.time == 0.0
        assert self.engine.tick == 0

    def test_get_simulation_time(self):
        """测试获取仿真时间"""
        assert self.engine.get_simulation_time() == 0.0

        self.engine.step(0.05)
        assert self.engine.get_simulation_time() == pytest.approx(0.05)

        self.engine.step(0.03)
        assert self.engine.get_simulation_time() == pytest.approx(0.08)

    def test_get_tick_count(self):
        """测试获取 tick 数"""
        assert self.engine.get_tick_count() == 0

        self.engine.step(0.01)
        assert self.engine.get_tick_count() == 1

        self.engine.step(0.01)
        assert self.engine.get_tick_count() == 2

    def test_multiple_bodies(self):
        """测试多个物体"""
        body1 = self.engine.add_body("sphere", 1.0, [0, 0, 5])
        body2 = self.engine.add_body("box", 2.0, [1, 0, 5])
        body3 = self.engine.add_body("sphere", 0.5, [2, 0, 5])

        assert self.engine.get_body_count() == 3

        state = self.engine.step(0.01)
        assert len(state["objects"]) == 3


class TestPhysicsAccuracy:
    """物理精度测试类"""

    def setup_method(self):
        """每个测试前的设置"""
        self.engine = PhysicsEngine()

    def teardown_method(self):
        """每个测试后的清理"""
        self.engine.reset()

    def test_free_fall_position(self):
        """测试自由落体位置（与理论值对比）"""
        # 初始高度 10m，初速度 0
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 10],
            velocity=[0, 0, 0]
        )

        # 仿真 1 秒
        dt = 0.01
        steps = 100
        for _ in range(steps):
            self.engine.step(dt)

        # 理论值: h = h0 - 0.5 * g * t^2 = 10 - 0.5 * 9.81 * 1^2 = 5.095
        final_pos = self.engine.get_body_position(body_id)
        theoretical_z = 10 - 0.5 * 9.81 * 1.0

        # 允许 1% 误差
        assert final_pos[2] == pytest.approx(theoretical_z, abs=0.05)

    def test_free_fall_velocity(self):
        """测试自由落体速度（与理论值对比）"""
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 10],
            velocity=[0, 0, 0]
        )

        # 仿真 1 秒
        dt = 0.01
        steps = 100
        for _ in range(steps):
            self.engine.step(dt)

        # 理论值: v = g * t = 9.81 * 1 = 9.81 m/s (向下)
        final_vel = self.engine.get_body_velocity(body_id)
        theoretical_vz = -9.81

        # 允许 1% 误差
        assert final_vel[2] == pytest.approx(theoretical_vz, abs=0.1)

    def test_uniform_motion(self):
        """测试匀速运动"""
        initial_pos = [0, 0, 0]
        velocity = [2, 0, 0]  # 2 m/s

        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=initial_pos,
            velocity=velocity
        )

        # 仿真 1 秒
        dt = 0.01
        steps = 100
        for _ in range(steps):
            self.engine.step(dt)

        # 理论值: x = x0 + v * t = 0 + 2 * 1 = 2 m
        final_pos = self.engine.get_body_position(body_id)
        theoretical_x = initial_pos[0] + velocity[0] * 1.0

        assert final_pos[0] == pytest.approx(theoretical_x, abs=0.01)

    def test_horizontal_projectile(self):
        """测试平抛运动"""
        # 初始位置 [0, 0, 10]，初速度 [5, 0, 0]（水平抛出）
        body_id = self.engine.add_body(
            shape="sphere",
            mass=1.0,
            position=[0, 0, 10],
            velocity=[5, 0, 0]
        )

        # 仿真 1 秒
        dt = 0.01
        steps = 100
        for _ in range(steps):
            self.engine.step(dt)

        final_pos = self.engine.get_body_position(body_id)

        # 理论值:
        # x = v * t = 5 * 1 = 5 m
        # z = h0 - 0.5 * g * t^2 = 10 - 0.5 * 9.81 * 1 = 5.095 m
        theoretical_x = 5 * 1.0
        theoretical_z = 10 - 0.5 * 9.81 * 1.0

        assert final_pos[0] == pytest.approx(theoretical_x, abs=0.05)
        assert final_pos[2] == pytest.approx(theoretical_z, abs=0.05)


if __name__ == "__main__":
    # 运行测试
    pytest.main([__file__, "-v", "--tb=short"])
