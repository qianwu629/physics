"""
ElectromagneticEngine 单元测试

测试电磁场物理引擎的核心功能
"""

import sys
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

import pytest
import numpy as np
from core.electromagnetic_engine import ElectromagneticEngine


class TestElectromagneticEngine:
    """ElectromagneticEngine 基础功能测试"""

    def setup_method(self):
        """每个测试前的设置"""
        self.engine = ElectromagneticEngine()

    def teardown_method(self):
        """每个测试后的清理"""
        self.engine.reset()
        self.engine.clear_efields()
        self.engine.clear_bfields()

    def test_initialization(self):
        """测试引擎初始化"""
        assert self.engine is not None
        assert self.engine.time == 0.0
        assert self.engine.tick == 0
        assert len(self.engine._charged_particles) == 0

    def test_add_charged_particle(self):
        """测试添加带电粒子"""
        particle_id = self.engine.add_charged_particle(
            shape="sphere",
            mass=1.0,
            charge=1.6e-19,  # 电子电荷量
            position=[0, 0, 0]
        )

        assert particle_id in self.engine._charged_particles
        assert self.engine._charged_particles[particle_id]["charge"] == 1.6e-19
        assert self.engine._charged_particles[particle_id]["mass"] == 1.0

    def test_add_positive_charge(self):
        """测试添加正电荷"""
        particle_id = self.engine.add_charged_particle(
            "sphere", 1.0, 1.0, [0, 0, 0]
        )

        assert self.engine._charged_particles[particle_id]["charge"] > 0

    def test_add_negative_charge(self):
        """测试添加负电荷"""
        particle_id = self.engine.add_charged_particle(
            "sphere", 1.0, -1.0, [0, 0, 0]
        )

        assert self.engine._charged_particles[particle_id]["charge"] < 0

    def test_set_efield(self):
        """测试设置电场"""
        self.engine.set_efield("efield_1", [1000, 0, 0])

        assert "efield_1" in self.engine._efields
        np.testing.assert_array_equal(
            self.engine._efields["efield_1"]["E"],
            np.array([1000, 0, 0], dtype=np.float64)
        )

    def test_set_bfield(self):
        """测试设置磁场"""
        self.engine.set_bfield("bfield_1", [0, 0, 1])

        assert "bfield_1" in self.engine._bfields
        np.testing.assert_array_equal(
            self.engine._bfields["bfield_1"]["B"],
            np.array([0, 0, 1], dtype=np.float64)
        )

    def test_multiple_efields(self):
        """测试多个电场叠加"""
        self.engine.set_efield("efield_1", [1000, 0, 0])
        self.engine.set_efield("efield_2", [0, 500, 0])

        # 测试叠加
        pos = np.array([0, 0, 0], dtype=np.float64)
        e_total = self.engine._get_total_efield(pos)
        np.testing.assert_array_equal(e_total, np.array([1000, 500, 0]))

    def test_efield_force_calculation(self):
        """测试电场力计算"""
        self.engine.set_efield("efield_1", [1000, 0, 0])

        # 正电荷
        p1 = self.engine.add_charged_particle("sphere", 1.0, 1.0, [0, 0, 0])
        self.engine.step_em(0.01)

        acc = self.engine.get_body_acceleration(p1)
        # F = qE = 1 * 1000 = 1000 N
        # a = F/m = 1000/1 = 1000 m/s²
        assert acc[0] == pytest.approx(1000, rel=0.01)

    def test_efield_negative_charge(self):
        """测试负电荷在电场中的运动（反向）"""
        self.engine.set_efield("efield_1", [1000, 0, 0])

        # 负电荷
        p1 = self.engine.add_charged_particle("sphere", 1.0, -1.0, [0, 0, 0])
        self.engine.step_em(0.01)

        acc = self.engine.get_body_acceleration(p1)
        # F = qE = -1 * 1000 = -1000 N
        # a = F/m = -1000/1 = -1000 m/s²
        assert acc[0] == pytest.approx(-1000, rel=0.01)

    def test_bfield_force_calculation(self):
        """测试磁场力计算（洛伦兹力）"""
        self.engine.set_bfield("bfield_1", [0, 0, 1])  # B = 1T in z-direction

        # 粒子在 x 方向运动
        p = self.engine.add_charged_particle(
            "sphere", 1.0, 1.0,
            [0, 0, 0],
            velocity=[10, 0, 0]
        )
        self.engine.step_em(0.01)

        acc = self.engine.get_body_acceleration(p)
        # F = q(v × B) = 1 * (10,0,0) × (0,0,1) = (0,-10,0)
        # a = F/m = (0, -10, 0)
        assert acc[0] == pytest.approx(0, abs=0.1)
        assert acc[1] == pytest.approx(-10, abs=0.1)

    def test_remove_efield(self):
        """测试移除电场"""
        self.engine.set_efield("efield_1", [1000, 0, 0])
        assert "efield_1" in self.engine._efields

        self.engine.remove_efield("efield_1")
        assert "efield_1" not in self.engine._efields

    def test_remove_bfield(self):
        """测试移除磁场"""
        self.engine.set_bfield("bfield_1", [0, 0, 1])
        assert "bfield_1" in self.engine._bfields

        self.engine.remove_bfield("bfield_1")
        assert "bfield_1" not in self.engine._bfields

    def test_clear_efields(self):
        """测试清除所有电场"""
        self.engine.set_efield("efield_1", [1000, 0, 0])
        self.engine.set_efield("efield_2", [0, 500, 0])
        assert len(self.engine._efields) == 2

        self.engine.clear_efields()
        assert len(self.engine._efields) == 0

    def test_clear_bfields(self):
        """测试清除所有磁场"""
        self.engine.set_bfield("bfield_1", [0, 0, 1])
        self.engine.set_bfield("bfield_2", [0, 1, 0])
        assert len(self.engine._bfields) == 2

        self.engine.clear_bfields()
        assert len(self.engine._bfields) == 0


class TestElectromagneticAccuracy:
    """电磁场物理精度测试"""

    def setup_method(self):
        """每个测试前的设置"""
        self.engine = ElectromagneticEngine()
        # 设置重力为零以避免干扰电磁场测试
        self.engine.set_gravity([0, 0, 0])

    def teardown_method(self):
        """每个测试后的清理"""
        self.engine.reset()
        self.engine.clear_efields()
        self.engine.clear_bfields()

    def test_efield_acceleration(self):
        """测试匀强电场中的加速（与理论值对比）"""
        # 设置电场 E = 1000 N/C in x-direction
        self.engine.set_efield("efield_1", [1000, 0, 0])

        # 粒子：m = 1kg, q = 1C, v0 = 0
        p = self.engine.add_charged_particle("sphere", 1.0, 1.0, [0, 0, 0])

        # 仿真 1 秒
        dt = 0.01
        steps = 100
        for _ in range(steps):
            self.engine.step_em(dt)

        # 理论值: a = qE/m = 1*1000/1 = 1000 m/s²
        # v = at = 1000*1 = 1000 m/s
        # x = 0.5*a*t² = 0.5*1000*1 = 500 m
        final_vel = self.engine.get_body_velocity(p)
        final_pos = self.engine.get_body_position(p)

        assert final_vel[0] == pytest.approx(1000, rel=0.01)
        assert final_pos[0] == pytest.approx(500, rel=0.01)

    def test_cyclotron_motion(self):
        """测试回旋运动（带电粒子在均匀磁场中的圆周运动）"""
        # B = 1T in z-direction
        self.engine.set_bfield("bfield_1", [0, 0, 1])

        # q = 1C, m = 1kg, v = (0, 10, 0), 从 (10, 0, 0) 开始
        # 回旋半径: r = mv/qB = 1*10/1*1 = 10 m
        # 回旋周期: T = 2πm/qB = 2π ≈ 6.28 s
        p = self.engine.add_charged_particle(
            "sphere", 1.0, 1.0,
            [10, 0, 0],  # 从 x=10 开始
            velocity=[0, 10, 0]
        )

        # 仿真一个周期
        dt = 0.01
        steps = int(6.28 / dt)
        for _ in range(steps):
            self.engine.step_em(dt)

        # 粒子应该回到起点附近（形成完整圆周）
        final_pos = self.engine.get_body_position(p)
        assert final_pos[0] == pytest.approx(10, abs=0.5)
        assert final_pos[1] == pytest.approx(0, abs=0.5)

    def test_combined_fields(self):
        """测试电磁场并存时的运动"""
        self.engine.set_efield("efield_1", [100, 0, 0])
        self.engine.set_bfield("bfield_1", [0, 0, 1])

        p = self.engine.add_charged_particle(
            "sphere", 1.0, 1.0,
            [0, 0, 0],
            velocity=[0, 10, 0]
        )

        # 粒子应该同时受到电场力和磁场力
        self.engine.step_em(0.01)
        acc = self.engine.get_body_acceleration(p)

        # F_e = qE = (100, 0, 0)
        # F_m = q(v × B) = 1 * (0,10,0) × (0,0,1) = (10, 0, 0)
        # F = (110, 0, 0)
        # a = (110, 0, 0)
        assert acc[0] == pytest.approx(110, abs=0.1)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
