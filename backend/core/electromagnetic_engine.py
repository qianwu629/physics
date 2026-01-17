"""
Electromagnetic Engine - 电磁场物理引擎

支持带电粒子在电场和磁场中的运动仿真
"""

from typing import List, Dict, Any, Optional
import numpy as np

from core.physics_engine import PhysicsEngine, ch
from utils.logging import logger


class ElectromagneticEngine(PhysicsEngine):
    """
    电磁场物理引擎

    继承 PhysicsEngine，添加电磁场功能。
    支持带电粒子在电场和磁场中的运动仿真。

    物理公式：
        - 电场力: F_e = qE
        - 磁场力（洛伦兹力）: F_m = q(v × B)
        - 总电磁力: F = q(E + v × B)
    """

    def __init__(self):
        """初始化电磁场引擎"""
        super().__init__()
        self._charged_particles: Dict[str, Dict] = {}
        self._efields: Dict[str, Dict] = {}
        self._bfields: Dict[str, Dict] = {}
        self._accelerations: Dict[str, List[float]] = {}  # 存储每个物体的当前加速度

        # 尝试导入 Rust 编译的 chrono_em 模块
        self._use_rust = False
        self._chrono_em = None
        try:
            import chrono_em
            # 检查是否有 Rust 编译的特征函数
            if hasattr(chrono_em, 'calc_lorentz_force'):
                self._chrono_em = chrono_em
                self._use_rust = True
                logger.info("使用 Rust 加速的电磁场计算")
            else:
                logger.warning("chrono_em 模块存在但不是 Rust 编译版本，使用 Python 实现")
        except ImportError:
            logger.warning("chrono_em 未编译，使用 Python 实现（回退模式）")

    def add_charged_particle(
        self,
        shape: str,
        mass: float,
        charge: float,
        position: List[float],
        velocity: Optional[List[float]] = None,
        rotation: Optional[List[float]] = None,
        **kwargs
    ) -> str:
        """
        添加带电粒子

        Args:
            shape: 形状类型 (sphere, box, cylinder)
            mass: 质量 (kg)
            charge: 电荷量 (C)
            position: 初始位置 [x, y, z] (m)
            velocity: 初始速度 [vx, vy, vz] (m/s)
            rotation: 旋转四元数 [x, y, z, w]
            **kwargs: 其他参数

        Returns:
            粒子 ID
        """
        body_id = self.add_body(shape, mass, position, velocity, rotation, **kwargs)

        self._charged_particles[body_id] = {
            "charge": charge,
            "mass": mass,
        }

        logger.info(f"添加带电粒子: {body_id}, 电荷: {charge} C")
        return body_id

    def set_efield(
        self,
        field_id: str,
        e_vector: List[float],
        region: Optional[Dict] = None
    ):
        """
        设置电场

        Args:
            field_id: 场 ID
            e_vector: 电场强度 [Ex, Ey, Ez] (N/C 或 V/m)
            region: 作用区域 (None 表示全空间)

        Region 格式:
            {
                "type": "unbounded" | "box",
                "min": [x, y, z],  # 仅 box 类型
                "max": [x, y, z]   # 仅 box 类型
            }
        """
        self._efields[field_id] = {
            "E": np.array(e_vector, dtype=np.float64),
            "region": region or {"type": "unbounded"}
        }
        logger.info(f"设置电场: {field_id}, E = {e_vector}")

    def set_bfield(
        self,
        field_id: str,
        b_vector: List[float],
        region: Optional[Dict] = None
    ):
        """
        设置磁场

        Args:
            field_id: 场 ID
            b_vector: 磁感应强度 [Bx, By, Bz] (T)
            region: 作用区域 (None 表示全空间)
        """
        self._bfields[field_id] = {
            "B": np.array(b_vector, dtype=np.float64),
            "region": region or {"type": "unbounded"}
        }
        logger.info(f"设置磁场: {field_id}, B = {b_vector}")

    def step_em(self, dt: float) -> Dict[str, Any]:
        """
        电磁场物理步进

        在每一步计算所有带电粒子受到的电磁力，打包为 Chrono 力，
        然后让 Chrono 引擎进行受力分析和运动状态计算。

        新实现方式：
        1. NumPy/SciPy 计算洛伦兹力 F = q(E + v × B)
        2. 将力打包为 Chrono 力，通过 add_force_to_body 传递给 PhysicsEngine
        3. Chrono 引擎的 step() 方法应用力并计算运动状态

        Args:
            dt: 时间步长 (s)

        Returns:
            当前状态字典
        """
        # 计算每个带电粒子的电磁力，并打包为 Chrono 力
        for body_id, particle in self._charged_particles.items():
            charge = particle["charge"]

            # 获取粒子状态
            pos = np.array(self.get_body_position(body_id), dtype=np.float64)
            vel = np.array(self.get_body_velocity(body_id), dtype=np.float64)

            # 计算总电场和磁场
            e_total = self._get_total_efield(pos)
            b_total = self._get_total_bfield(pos)

            # 计算洛伦兹力: F = q(E + v × B)
            if self._use_rust:
                # 使用 Rust 计算（高性能）
                force = self._chrono_em.calc_lorentz_force(
                    charge,
                    vel.tolist(),
                    e_total.tolist(),
                    b_total.tolist()
                )
                force = np.array(force, dtype=np.float64)
            else:
                # Python 回退实现
                force = self._calc_lorentz_force_py(charge, vel, e_total, b_total)

            # 计算加速度并存储: a = F/m（用于 get_body_acceleration 查询）
            mass = particle["mass"]
            acc = force / mass
            self._accelerations[body_id] = acc.tolist()

            # 将 NumPy 计算的力打包为 Chrono 力，传递给 PhysicsEngine
            # PhysicsEngine.step() 会应用这些力，让 Chrono 计算运动状态
            self.add_force_to_body(body_id, force.tolist())

            logger.debug(f"电磁力 {body_id}: F={force}, a={acc}")

        # 调用父类 step()，让 Chrono 应用力并计算运动状态
        # Chrono 的 DoStepDynamics() 会：
        # 1. 应用所有通过 add_force_to_body 添加的力
        # 2. 求解动力学方程
        # 3. 更新位置和速度
        return self.step(dt)

    def _get_total_efield(self, position: np.ndarray) -> np.ndarray:
        """计算位置处的总电场"""
        e_total = np.zeros(3, dtype=np.float64)

        for field in self._efields.values():
            if self._is_in_region(position, field["region"]):
                e_total += field["E"]

        return e_total

    def _get_total_bfield(self, position: np.ndarray) -> np.ndarray:
        """计算位置处的总磁场"""
        b_total = np.zeros(3, dtype=np.float64)

        for field in self._bfields.values():
            if self._is_in_region(position, field["region"]):
                b_total += field["B"]

        return b_total

    def _is_in_region(self, position: np.ndarray, region: Dict) -> bool:
        """检查位置是否在场区域内"""
        if region["type"] == "unbounded":
            return True
        elif region["type"] == "box":
            min_b = np.array(region["min"], dtype=np.float64)
            max_b = np.array(region["max"], dtype=np.float64)
            return np.all(min_b <= position) and np.all(position <= max_b)
        return False

    def _calc_lorentz_force_py(
        self,
        charge: float,
        velocity: np.ndarray,
        efield: np.ndarray,
        bfield: np.ndarray
    ) -> np.ndarray:
        """
        Python 回退实现：计算洛伦兹力

        F = q(E + v × B)
        """
        # F_e = qE
        fe = charge * efield

        # F_m = q(v × B)
        # 叉乘: v × B = (vy*Bz - vz*By, vz*Bx - vx*Bz, vx*By - vy*Bx)
        vx, vy, vz = velocity
        Bx, By, Bz = bfield
        v_cross_b = np.array([
            vy * Bz - vz * By,
            vz * Bx - vx * Bz,
            vx * By - vy * Bx
        ], dtype=np.float64)
        fm = charge * v_cross_b

        # F = Fe + Fm
        return fe + fm

    def get_particle_info(self, body_id: str) -> Dict[str, Any]:
        """
        获取带电粒子详细信息

        Args:
            body_id: 粒子 ID

        Returns:
            粒子信息字典
        """
        if body_id not in self._charged_particles:
            raise ValueError(f"粒子 {body_id} 不存在或不是带电粒子")

        info = self.get_body_info(body_id)
        info["charge"] = self._charged_particles[body_id]["charge"]
        return info

    def remove_efield(self, field_id: str):
        """移除电场"""
        if field_id in self._efields:
            del self._efields[field_id]
            logger.info(f"移除电场: {field_id}")

    def remove_bfield(self, field_id: str):
        """移除磁场"""
        if field_id in self._bfields:
            del self._bfields[field_id]
            logger.info(f"移除磁场: {field_id}")

    def clear_efields(self):
        """清除所有电场"""
        self._efields.clear()
        logger.info("清除所有电场")

    def clear_bfields(self):
        """清除所有磁场"""
        self._bfields.clear()
        logger.info("清除所有磁场")

    def get_body_acceleration(self, body_id: str) -> List[float]:
        """
        获取物体加速度

        重写父类方法，返回电磁场步进中计算的加速度
        """
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")

        # 如果有存储的加速度（来自电磁场步进），返回它
        if body_id in self._accelerations:
            return self._accelerations[body_id]

        # 否则使用父类的默认实现
        return super().get_body_acceleration(body_id)
