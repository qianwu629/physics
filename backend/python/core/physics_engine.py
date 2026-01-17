"""
Chrono 物理引擎封装

封装 Project Chrono 引擎，提供简单的 Python 接口
用于创建刚体、设置物理属性、执行仿真步进
"""

import time
from typing import List, Dict, Any, Optional, Tuple
import uuid

try:
    import chrono as ch
    import chrono.vehicle as ch_vehicle
    import chrono.sensor as ch_sensor
except ImportError:
    raise ImportError(
        "无法导入 Chrono。请确保 Chrono 已正确安装，"
        "且 CHRONO_DATA_DIR 环境变量已配置。"
    )


class PhysicsEngine:
    """
    Chrono 物理引擎封装类

    提供简化的接口来:
    - 创建物理系统
    - 添加刚体
    - 设置重力和力
    - 执行仿真步进
    - 获取物体状态
    """

    def __init__(self, solver_type: str = "NSC"):
        """
        初始化物理引擎

        Args:
            solver_type: 求解器类型 ("NSC" 或 "SMC")
        """
        # 创建物理系统
        if solver_type == "NSC":
            self.system = ch.ChSystemNSC()
        else:
            self.system = ch.ChSystemSMC()

        # 设置重力 (默认: 地球重力，Z 轴向下)
        self.system.SetGravitationalAcceleration(ch.ChVector3d(0, 0, -9.81))

        # 存储物体映射: body_id -> ChBody
        self.bodies: Dict[str, ch.ChBody] = {}

        # 仿真时间
        self.time = 0.0
        self.tick = 0

        # 仿真步长
        self.dt = 0.01

    def add_body(
        self,
        shape: str,
        mass: float,
        position: List[float],
        size: Optional[List[float]] = None,
        velocity: Optional[List[float]] = None,
        rotation: Optional[List[float]] = None,
        fixed: bool = False,
        material: Optional[Dict[str, float]] = None,
    ) -> str:
        """
        添加刚体到仿真系统

        Args:
            shape: 形状类型 ("sphere", "box", "cylinder")
            mass: 质量 (kg)
            position: 初始位置 [x, y, z] (m)
            size: 尺寸参数
                - sphere: [radius]
                - box: [x, y, z]
                - cylinder: [radius, height]
            velocity: 初始速度 [vx, vy, vz] (m/s)
            rotation: 初始旋转 (四元数) [w, x, y, z]
            fixed: 是否固定
            material: 材料属性 {"friction": float, "restitution": float}

        Returns:
            body_id: 物体 ID
        """
        body_id = str(uuid.uuid4())

        # 创建刚体
        body = ch.ChBody()

        # 设置质量
        if not fixed:
            body.SetMass(mass)
        else:
            body.SetBodyFixed(True)

        # 设置位置
        body.SetPos(ch.ChVector3d(*position))

        # 设置旋转 (四元数)
        if rotation:
            quat = ch.ChQuaternionD(*rotation)
            body.SetRot(quat)

        # 设置速度
        if velocity:
            body.SetPos_dt(ch.ChVector3d(*velocity))

        # 设置材料属性
        if material:
            if "friction" in material:
                body.SetFriction(material["friction"])
            if "restitution" in material:
                body.SetRestitution(material["restitution"])

        # 创建碰撞形状和可视化
        if shape == "sphere":
            radius = size[0] if size else 0.5
            shape_geometry = ch.ChSphereShape(radius)
            body.AddCollisionShape(shape_geometry, ch.ChFramed())
            # 可视化
            vis_shape = ch.ChSphereShape(radius)
            body.AddVisualShape(vis_shape)

        elif shape == "box":
            dims = size if size else [1, 1, 1]
            shape_geometry = ch.ChBoxShape(*dims)
            body.AddCollisionShape(shape_geometry, ch.ChFramed())
            # 可视化
            vis_shape = ch.ChBoxShape(*dims)
            body.AddVisualShape(vis_shape)

        elif shape == "cylinder":
            radius = size[0] if size else 0.5
            height = size[1] if len(size) > 1 else 1.0
            # Chrono 的圆柱体沿 Z 轴
            shape_geometry = ch.ChCylinderShape(radius, height / 2)
            body.AddCollisionShape(shape_geometry, ch.ChFramed())
            # 可视化
            vis_shape = ch.ChCylinderShape(radius, height / 2)
            body.AddVisualShape(vis_shape)

        # 添加到系统
        self.system.AddBody(body)
        self.bodies[body_id] = body

        return body_id

    def add_force(self, body_id: str, force: List[float]) -> bool:
        """
        对物体施加力

        Args:
            body_id: 物体 ID
            force: 力向量 [fx, fy, fz] (N)

        Returns:
            成功返回 True
        """
        if body_id not in self.bodies:
            return False

        body = self.bodies[body_id]
        body.SetForce(ch.ChVector3d(*force))
        return True

    def add_torque(self, body_id: str, torque: List[float]) -> bool:
        """
        对物体施加力矩

        Args:
            body_id: 物体 ID
            torque: 力矩向量 [tx, ty, tz] (N·m)

        Returns:
            成功返回 True
        """
        if body_id not in self.bodies:
            return False

        body = self.bodies[body_id]
        body.SetTorque(ch.ChVector3d(*torque))
        return True

    def set_gravity(self, gravity: List[float]):
        """
        设置重力加速度

        Args:
            gravity: 重力向量 [gx, gy, gz] (m/s²)
        """
        self.system.SetGravitationalAcceleration(ch.ChVector3d(*gravity))

    def set_step_size(self, dt: float):
        """
        设置仿真步长

        Args:
            dt: 步长 (秒)
        """
        self.dt = dt

    def step(self, dt: Optional[float] = None) -> Dict[str, Any]:
        """
        执行单步仿真

        Args:
            dt: 步长 (秒)，默认使用 self.dt

        Returns:
            仿真状态字典
        """
        step_dt = dt if dt is not None else self.dt

        # 执行步进
        self.system.DoStepDynamics(step_dt)

        # 更新时间
        self.time += step_dt
        self.tick += 1

        return self.get_state()

    def get_state(self) -> Dict[str, Any]:
        """
        获取当前仿真状态

        Returns:
            状态字典，包含所有物体的位置、速度等
        """
        objects = []

        for body_id, body in self.bodies.items():
            # 获取位置
            pos = body.GetPos()
            position = [pos.x(), pos.y(), pos.z()]

            # 获取旋转 (四元数)
            rot = body.GetRot()
            rotation = [rot.e0(), rot.e1(), rot.e2(), rot.e3()]

            # 获取速度
            vel = body.GetPos_dt()
            velocity = [vel.x(), vel.y(), vel.z()]

            # 获取角速度
            ang_vel = body.GetWvel_par()
            angular_velocity = [ang_vel.x(), ang_vel.y(), ang_vel.z()]

            # 获取质量
            mass = body.GetMass()

            objects.append({
                "id": body_id,
                "position": position,
                "rotation": rotation,
                "velocity": velocity,
                "angular_velocity": angular_velocity,
                "mass": mass,
            })

        return {
            "time": self.time,
            "tick": self.tick,
            "objects": objects,
        }

    def reset(self):
        """重置仿真到初始状态"""
        # 重新初始化
        solver_type = "NSC" if isinstance(self.system, ch.ChSystemNSC) else "SMC"
        self.__init__(solver_type)

    def get_body_count(self) -> int:
        """获取物体数量"""
        return len(self.bodies)

    def remove_body(self, body_id: str) -> bool:
        """
        移除物体

        Args:
            body_id: 物体 ID

        Returns:
            成功返回 True
        """
        if body_id not in self.bodies:
            return False

        body = self.bodies[body_id]
        self.system.RemoveBody(body)
        del self.bodies[body_id]
        return True
