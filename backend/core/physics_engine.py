"""
物理引擎封装

封装 Project Chrono 引擎，提供简化的 Python 接口
"""

import sys
import os
from pathlib import Path
from typing import Dict, List, Any, Optional
import time

# 设置 Chrono 数据路径
CHRONO_DATA_DIR = str(Path(__file__).parent.parent.parent / "chrono" / "data")
os.environ.setdefault('CHRONO_DATA_DIR', CHRONO_DATA_DIR)

# 添加 Chrono Python 绑定路径
CHRONO_BIN_PATH = Path(__file__).parent.parent.parent / "chrono" / "bin"
CHRONO_PY_PATH = CHRONO_BIN_PATH / "pychrono"

# Windows 下需要添加 DLL 目录
if sys.platform == 'win32' and sys.version_info >= (3, 8):
    try:
        os.add_dll_directory(str(CHRONO_BIN_PATH))
    except Exception:
        pass

# 添加到 sys.path（使用 bin 目录，这样 import pychrono 可以找到模块）
if str(CHRONO_BIN_PATH) not in sys.path:
    sys.path.insert(0, str(CHRONO_BIN_PATH))

try:
    import pychrono as ch
    from pychrono import ChVector3d, ChQuaterniond
    # ChAxis_Y 常量 - Y 轴方向
    CH_AXIS_Y = 1  # ChAxis_Y 的整数值
except ImportError:
    # 如果 Chrono 未安装，创建模拟类用于开发
    print("警告: Chrono 引擎未找到，使用模拟模式")

    CH_AXIS_Y = 1  # 模拟模式下的默认值

    class ChVector3d:
        def __init__(self, x=0, y=0, z=0):
            self.x, self.y, self.z = x, y, z

        def to_list(self):
            return [self.x, self.y, self.z]

    class ChQuaterniond:
        def __init__(self, e0=1, e1=0, e2=0, e3=0):
            self.e0, self.e1, self.e2, self.e3 = e0, e1, e2, e3

        def to_list(self):
            return [self.e1, self.e2, self.e3, self.e0]

    class ChBody:
        pass

    class ChSystemNSC:
        pass

    ch = None


from utils.logging import logger
from utils.id_generator import generate_object_id


class PhysicsEngine:
    """
    物理引擎封装类

    提供简化的接口来创建和管理物理仿真
    """

    def __init__(self):
        """初始化物理引擎"""
        self._gravity = [0, 0, -9.81]  # 默认重力

        if ch is not None:
            self.system = ch.ChSystemNSC()
            self.system.SetGravitationalAcceleration(ch.ChVector3d(0, 0, -9.81))
            logger.info("Chrono 物理引擎初始化成功")
        else:
            self.system = None
            self._bodies_data = {}
            logger.warning("使用模拟模式（Chrono 未安装）")

        self.bodies: Dict[str, Any] = {}
        self.forces: Dict[str, Any] = {}  # 存储恒定力对象
        self.time = 0.0
        self.tick = 0

    def add_body(
        self,
        shape: str,
        mass: float,
        position: List[float],
        velocity: Optional[List[float]] = None,
        rotation: Optional[List[float]] = None,
        **kwargs
    ) -> str:
        """添加刚体"""
        logger.info(f"========== DEBUG add_body called: shape={shape}, mass={mass}, kwargs={kwargs} ==========")
        print(f"========== DEBUG add_body called: shape={shape}, mass={mass}, kwargs={kwargs} ==========")
        """
        添加刚体

        Args:
            shape: 形状类型 (sphere, box, cylinder, plane)
            mass: 质量 (kg)
            position: 初始位置 [x, y, z] (m)
            velocity: 初始速度 [vx, vy, vz] (m/s)
            rotation: 旋转四元数 [x, y, z, w]
            **kwargs: 其他参数

        Returns:
            物体 ID
        """
        body_id = generate_object_id()

        if ch is not None:
            body = self._create_chrono_body(shape, mass, position, velocity, rotation, **kwargs)
            self.system.Add(body)
            self.bodies[body_id] = body
        else:
            # 模拟模式
            # 验证形状类型
            valid_shapes = ["sphere", "box", "cylinder", "plane"]
            if shape not in valid_shapes:
                raise ValueError(f"不支持的形状: {shape}")
            self._bodies_data[body_id] = {
                "shape": shape,
                "mass": mass,
                "position": list(position),
                "velocity": list(velocity) if velocity else [0, 0, 0],
                "rotation": list(rotation) if rotation else [0, 0, 0, 1],
            }
            self.bodies[body_id] = body_id

        logger.info(f"添加刚体: {body_id}, 形状: {shape}, 质量: {mass}")
        return body_id

    def _create_chrono_body(
        self,
        shape: str,
        mass: float,
        position: List[float],
        velocity: Optional[List[float]],
        rotation: Optional[List[float]],
        **kwargs
    ):
        """创建 Chrono 刚体"""
        if shape == "sphere":
            radius = kwargs.get("radius", 0.5)
            body = ch.ChBodyEasySphere(radius, mass)
        elif shape == "box":
            size = kwargs.get("size", [1, 1, 1])
            body = ch.ChBodyEasyBox(size[0], size[1], size[2], mass)
        elif shape == "cylinder":
            radius = kwargs.get("radius", 0.5)
            height = kwargs.get("height", 1.0)
            # ChBodyEasyCylinder 需要轴方向作为第一个参数
            # 使用整数值: 0=X轴, 1=Y轴, 2=Z轴
            print(f"DEBUG: Creating cylinder with CH_AXIS_Y={CH_AXIS_Y}, radius={radius}, height={height}, mass={mass}")
            body = ch.ChBodyEasyCylinder(CH_AXIS_Y, radius, height, mass)
            print(f"DEBUG: Cylinder created successfully: {body}")
        elif shape == "plane":
            body = ch.ChBodyEasyBox(100, 100, 0.1, 0)
        else:
            raise ValueError(f"不支持的形状: {shape}")

        # 显式设置质量（ChBodyEasy* 构造函数可能基于密度计算质量）
        # 使用 SetMass 确保质量是我们期望的值
        if shape != "plane":
            body.SetMass(mass)

        # 设置位置
        body.SetPos(ch.ChVector3d(*position))

        # 设置速度
        if velocity:
            body.SetPosDt(ch.ChVector3d(*velocity))

        # 设置旋转
        if rotation:
            q = ch.ChQuaterniond()
            q.e0, q.e1, q.e2, q.e3 = rotation[3], rotation[0], rotation[1], rotation[2]
            body.SetRot(q)

        return body

    def add_force(self, body_id: str, force: List[float]):
        """
        施加力 - 简化实现，直接更新物体速度

        注意：这在当前物理步中立即生效，对于更精确的模拟，
        应该使用 Chrono 的 ChForce 对象并让物理引擎在步进时处理

        Args:
            body_id: 物体 ID
            force: 力向量 [fx, fy, fz] (N)
        """
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")

        if ch is not None:
            body = self.bodies[body_id]
            # 获取物体质量和当前速度
            mass = body.GetMass()
            current_vel = body.GetPosDt()

            # 计算加速度 a = F/m
            ax = force[0] / mass
            ay = force[1] / mass
            az = force[2] / mass

            # 使用当前时间步长估计速度变化
            # 注意：这是简化实现，假设力在整个时间步内恒定
            dt = 0.01  # 默认时间步，实际应该从系统获取
            new_vel = ch.ChVector3d(
                current_vel.x + ax * dt,
                current_vel.y + ay * dt,
                current_vel.z + az * dt
            )
            body.SetPosDt(new_vel)
        else:
            # 模拟模式：记录力
            self._bodies_data[body_id]["force"] = list(force)

        logger.debug(f"施加力: {body_id}, 力: {force}")

    def add_force_to_body(self, body_id: str, force: List[float]):
        """
        添加恒定力到物体（匀变速运动使用）

        对于匀变速运动，我们通过记录恒定力并在 get_body_acceleration 中
        返回包含该力的加速度来实现。这是简化实现，避免了 ChForce API 的复杂性。

        Args:
            body_id: 物体 ID
            force: 力向量 [fx, fy, fz] (N)
        """
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")

        if ch is not None:
            # Chrono 模式：保存力信息，在 get_body_acceleration 中使用
            # 这样可以避免使用复杂的 ChForce API
            self.forces[body_id] = {
                "force": ch.ChVector3d(force[0], force[1], force[2]),
                "body": self.bodies[body_id]
            }
            logger.debug(f"记录恒定力（Chrono 模式）: {body_id}, 力: {force}")
        else:
            # 模拟模式：记录力，在步进时应用
            self._bodies_data[body_id]["constant_force"] = list(force)
            self.forces[body_id] = force

        logger.info(f"添加恒定力: {body_id}, 力: {force}")

    def set_gravity(self, gravity: List[float]):
        """
        设置重力加速度

        Args:
            gravity: 重力加速度 [gx, gy, gz] (m/s²)
        """
        if ch is not None:
            self.system.SetGravitationalAcceleration(ch.ChVector3d(*gravity))
        else:
            self._gravity = list(gravity)

        logger.info(f"设置重力: {gravity}")

    def step(self, dt: float) -> Dict[str, Any]:
        """
        物理步进

        Args:
            dt: 时间步长 (s)

        Returns:
            当前状态字典
        """
        if ch is not None:
            # 应用通过 add_force_to_body 添加的恒定力
            for body_id, force_data in list(self.forces.items()):
                if isinstance(force_data, dict) and "body" in force_data:
                    body = force_data["body"]
                    force = force_data["force"]
                    mass = body.GetMass()

                    # 获取当前速度
                    current_vel = body.GetPosDt()

                    # 计算加速度 a = F/m
                    ax = force.x / mass
                    ay = force.y / mass
                    az = force.z / mass

                    # 更新速度 v = v0 + a*dt
                    new_vel = ch.ChVector3d(
                        current_vel.x + ax * dt,
                        current_vel.y + ay * dt,
                        current_vel.z + az * dt
                    )
                    body.SetPosDt(new_vel)
                    logger.debug(f"应用恒定力到 {body_id}: a=({ax}, {ay}, {az}), v=({new_vel.x}, {new_vel.y}, {new_vel.z})")

            # 执行 Chrono 物理步进
            self.system.DoStepDynamics(dt)
        else:
            self._simulation_step_mock(dt)

        self.time += dt
        self.tick += 1

        return self.get_state()

    def _simulation_step_mock(self, dt: float):
        """模拟步进（开发测试用）"""
        for body_id, data in self._bodies_data.items():
            # 简单的欧拉积分
            # 使用存储的重力值
            gx, gy, gz = self._gravity

            # 优先使用 constant_force（匀变速运动）
            if "constant_force" in data:
                ax = data["constant_force"][0] / data["mass"] + gx
                ay = data["constant_force"][1] / data["mass"] + gy
                az = data["constant_force"][2] / data["mass"] + gz
            elif "force" in data:
                ax = data["force"][0] / data["mass"] + gx
                ay = data["force"][1] / data["mass"] + gy
                az = data["force"][2] / data["mass"] + gz
            else:
                ax, ay, az = gx, gy, gz

            # 更新速度
            data["velocity"][0] += ax * dt
            data["velocity"][1] += ay * dt
            data["velocity"][2] += az * dt

            # 更新位置
            data["position"][0] += data["velocity"][0] * dt
            data["position"][1] += data["velocity"][1] * dt
            data["position"][2] += data["velocity"][2] * dt

    def get_state(self) -> Dict[str, Any]:
        """
        获取当前状态

        Returns:
            状态字典
        """
        objects = []

        if ch is not None:
            for body_id, body in self.bodies.items():
                pos = body.GetPos()
                rot = body.GetRot()
                vel = body.GetPosDt()

                objects.append({
                    "id": body_id,
                    "position": [pos.x, pos.y, pos.z],
                    "rotation": [rot.e1, rot.e2, rot.e3, rot.e0],
                    "velocity": [vel.x, vel.y, vel.z],
                })
        else:
            for body_id, body_obj in self.bodies.items():
                data = self._bodies_data[body_id]
                objects.append({
                    "id": body_id,
                    "position": data["position"],
                    "rotation": data["rotation"],
                    "velocity": data["velocity"],
                })

        return {
            "tick": self.tick,
            "time": self.time,
            "objects": objects,
        }

    def reset(self):
        """重置仿真"""
        if ch is not None:
            # 清除所有物体
            for body in self.bodies.values():
                self.system.Remove(body)
            self.bodies.clear()
        else:
            self._bodies_data.clear()
            self.bodies.clear()

        self.time = 0.0
        self.tick = 0
        logger.info("仿真已重置")

    def get_body_acceleration(self, body_id: str) -> List[float]:
        """获取物体加速度"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            mass = body.GetMass()

            # 获取重力加速度
            grav = self.system.GetGravitationalAcceleration()

            # 累加所有外力（不包括重力）
            total_force_x = 0.0
            total_force_y = 0.0
            total_force_z = 0.0

            # 检查是否有通过 add_force_to_body 添加的恒定力
            if body_id in self.forces and isinstance(self.forces[body_id], dict):
                # 新格式：{"force": ChVector3d, "body": ChBody}
                force_data = self.forces[body_id]
                f = force_data["force"]
                total_force_x += f.x
                total_force_y += f.y
                total_force_z += f.z
                logger.debug(f"  恒定力: [{f.x}, {f.y}, {f.z}]")

            # 加上重力
            total_force_x += grav.x * mass
            total_force_y += grav.y * mass
            total_force_z += grav.z * mass

            logger.debug(f"总力: [{total_force_x}, {total_force_y}, {total_force_z}]")
            logger.debug(f"重力: [{grav.x}, {grav.y}, {grav.z}]")

            # a = F/m
            return [total_force_x / mass, total_force_y / mass, total_force_z / mass]
        else:
            data = self._bodies_data[body_id]
            gx, gy, gz = self._gravity
            # 优先使用 constant_force
            if "constant_force" in data:
                return [
                    data["constant_force"][0] / data["mass"] + gx,
                    data["constant_force"][1] / data["mass"] + gy,
                    data["constant_force"][2] / data["mass"] + gz,
                ]
            elif "force" in data:
                return [
                    data["force"][0] / data["mass"] + gx,
                    data["force"][1] / data["mass"] + gy,
                    data["force"][2] / data["mass"] + gz,
                ]
            return [gx, gy, gz]

    def get_body_velocity(self, body_id: str) -> List[float]:
        """获取物体速度"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            vel = body.GetPosDt()
            return [vel.x, vel.y, vel.z]
        else:
            return self._bodies_data[body_id]["velocity"]

    def get_body_position(self, body_id: str) -> List[float]:
        """获取物体位置"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            pos = body.GetPos()
            return [pos.x, pos.y, pos.z]
        else:
            return self._bodies_data[body_id]["position"]

    def set_body_velocity(self, body_id: str, velocity: List[float]):
        """设置物体速度"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            body.SetPosDt(ch.ChVector3d(*velocity))
        else:
            self._bodies_data[body_id]["velocity"] = list(velocity)
        logger.debug(f"设置速度: {body_id}, 速度: {velocity}")

    def set_body_position(self, body_id: str, position: List[float]):
        """设置物体位置"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            body.SetPos(ch.ChVector3d(*position))
        else:
            self._bodies_data[body_id]["position"] = list(position)
        logger.debug(f"设置位置: {body_id}, 位置: {position}")

    def remove_body(self, body_id: str):
        """移除刚体"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        if ch is not None:
            body = self.bodies[body_id]
            self.system.Remove(body)
        else:
            del self._bodies_data[body_id]
        del self.bodies[body_id]
        logger.info(f"移除刚体: {body_id}")

    def get_body_info(self, body_id: str) -> Dict[str, Any]:
        """获取物体详细信息"""
        if body_id not in self.bodies:
            raise ValueError(f"物体 {body_id} 不存在")
        info = {
            "id": body_id,
            "position": self.get_body_position(body_id),
            "velocity": self.get_body_velocity(body_id),
            "acceleration": self.get_body_acceleration(body_id),
        }
        if ch is not None:
            body = self.bodies[body_id]
            info["mass"] = body.GetMass()
            rot = body.GetRot()
            info["rotation"] = [rot.e1, rot.e2, rot.e3, rot.e0]
        else:
            info["mass"] = self._bodies_data[body_id]["mass"]
            info["rotation"] = self._bodies_data[body_id]["rotation"]
        return info

    def get_simulation_time(self) -> float:
        """获取当前仿真时间"""
        return self.time

    def get_tick_count(self) -> int:
        """获取当前 tick 数"""
        return self.tick

    def get_body_count(self) -> int:
        """获取物体数量"""
        return len(self.bodies)

    def enable_collision_detection(self, restitution: float = 1.0):
        """
        启用碰撞检测

        Args:
            restitution: 恢复系数 (e=1 完全弹性, 0<e<1 非弹性, e=0 完全非弹性)
        """
        if ch is not None:
            # Chrono 引擎默认启用碰撞检测
            # 记录恢复系数用于物理模拟
            self._restitution = restitution

            # 尝试设置碰撞材料（如果 API 可用）
            try:
                # 启用系统级碰撞检测
                self.system.SetCollide(True)
                logger.info(f"碰撞检测已启用 (恢复系数 e={restitution})")
            except AttributeError as e:
                logger.warning(f"无法启用碰撞检测: {e}")
                logger.info("使用默认物理设置")
        else:
            # 模拟模式：记录恢复系数
            self._restitution = restitution
            logger.info(f"碰撞检测已启用 (模拟模式, e={restitution})")

    def get_all_bodies_states(self) -> Dict[str, Dict[str, Any]]:
        """
        获取所有物体的状态
        
        Returns:
            字典，键为 body_id，值为包含 position, velocity, rotation 的字典
        """
        states = {}
        for body_id in self.bodies:
            try:
                info = self.get_body_info(body_id)
                states[body_id] = {
                    "position": info["position"],
                    "velocity": info["velocity"],
                    "rotation": info["rotation"],
                }
            except Exception as e:
                logger.warning(f"获取物体 {body_id} 状态失败: {e}")
                continue
        return states
