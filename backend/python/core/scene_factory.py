"""
场景工厂 (Scene Factory)

根据场景类型创建预配置的物理仿真系统
支持高中物理常见的运动类型
"""

from typing import Dict, Any
from .physics_engine import PhysicsEngine


class SceneFactory:
    """
    场景工厂类

    提供静态方法根据场景类型创建预配置的物理引擎
    """

    @staticmethod
    def create(scene_type: str, params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建指定类型的场景

        Args:
            scene_type: 场景类型
            params: 场景参数

        Returns:
            配置好的 PhysicsEngine 实例
        """
        factory_methods = {
            "uniform_motion": SceneFactory.create_uniform_motion,
            "accelerated_motion": SceneFactory.create_accelerated_motion,
            "projectile_motion": SceneFactory.create_projectile_motion,
            "circular_motion": SceneFactory.create_circular_motion,
            "harmonic_motion": SceneFactory.create_harmonic_motion,
            "free_fall": SceneFactory.create_free_fall,
            "collision": SceneFactory.create_collision,
        }

        if scene_type not in factory_methods:
            raise ValueError(f"未知场景类型: {scene_type}")

        return factory_methods[scene_type](params)

    @staticmethod
    def create_uniform_motion(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建匀速直线运动场景

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                velocity: 初速度向量 [vx, vy, vz] (m/s)，默认 [1, 0, 0]
                position: 初始位置 [x, y, z] (m)，默认 [0, 0, 0]

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 关闭重力 (纯匀速运动)
        engine.set_gravity([0, 0, 0])

        # 参数默认值
        mass = params.get("mass", 1.0)
        velocity = params.get("velocity", [1.0, 0.0, 0.0])
        position = params.get("position", [0.0, 0.0, 0.0])

        # 添加物体
        engine.add_body(
            shape="sphere",
            mass=mass,
            position=position,
            velocity=velocity,
            size=[0.5],
        )

        return engine

    @staticmethod
    def create_accelerated_motion(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建匀变速直线运动场景

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                acceleration: 加速度向量 [ax, ay, az] (m/s²)，默认 [0, 0, -9.81]
                velocity: 初速度向量 [vx, vy, vz] (m/s)，默认 [0, 0, 10]
                position: 初始位置 [x, y, z] (m)，默认 [0, 0, 0]

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 参数默认值
        mass = params.get("mass", 1.0)
        acceleration = params.get("acceleration", [0.0, 0.0, -9.81])
        velocity = params.get("velocity", [0.0, 0.0, 10.0])
        position = params.get("position", [0.0, 0.0, 0.0])

        # 设置重力 = 加速度
        engine.set_gravity(acceleration)

        # 添加物体
        engine.add_body(
            shape="sphere",
            mass=mass,
            position=position,
            velocity=velocity,
            size=[0.5],
        )

        return engine

    @staticmethod
    def create_projectile_motion(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建抛体运动场景

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                velocity: 初速度向量 [vx, vy, vz] (m/s)，默认 [10, 0, 15]
                position: 初始位置 [x, y, z] (m)，默认 [0, 0, 0]
                gravity: 重力加速度 (m/s²)，默认 -9.81

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 参数默认值
        mass = params.get("mass", 1.0)
        velocity = params.get("velocity", [10.0, 0.0, 15.0])
        position = params.get("position", [0.0, 0.0, 0.0])
        gravity = params.get("gravity", -9.81)

        # 设置重力
        engine.set_gravity([0, 0, gravity])

        # 添加抛体
        engine.add_body(
            shape="sphere",
            mass=mass,
            position=position,
            velocity=velocity,
            size=[0.3],
        )

        # 添加地面 (固定)
        engine.add_body(
            shape="box",
            mass=0,
            position=[0, 0, -0.5],
            size=[50, 50, 1],
            fixed=True,
        )

        return engine

    @staticmethod
    def create_circular_motion(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建匀速圆周运动场景

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                radius: 半径 (m)，默认 5.0
                angular_velocity: 角速度 (rad/s)，默认 2.0
                center: 圆心位置 [x, y, z] (m)，默认 [0, 0, 0]

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 关闭重力 (简化模型)
        engine.set_gravity([0, 0, 0])

        # 参数默认值
        mass = params.get("mass", 1.0)
        radius = params.get("radius", 5.0)
        angular_velocity = params.get("angular_velocity", 2.0)
        center = params.get("center", [0.0, 0.0, 0.0])

        # 计算初始速度 (切向速度)
        v = angular_velocity * radius
        velocity = [0, v, 0]  # Y 方向切向速度

        # 初始位置 (X 轴上)
        position = [center[0] + radius, center[1], center[2]]

        # 添加物体
        engine.add_body(
            shape="sphere",
            mass=mass,
            position=position,
            velocity=velocity,
            size=[0.5],
        )

        # 添加中心点 (可视化)
        engine.add_body(
            shape="sphere",
            mass=0,
            position=center,
            size=[0.2],
            fixed=True,
        )

        return engine

    @staticmethod
    def create_harmonic_motion(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建简谐运动场景 (弹簧振子)

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                amplitude: 振幅 (m)，默认 2.0
                frequency: 频率 (Hz)，默认 1.0
                equilibrium: 平衡位置 [x, y, z] (m)，默认 [0, 0, 0]

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 关闭重力 (水平弹簧)
        engine.set_gravity([0, 0, 0])

        # 参数默认值
        mass = params.get("mass", 1.0)
        amplitude = params.get("amplitude", 2.0)
        frequency = params.get("frequency", 1.0)
        equilibrium = params.get("equilibrium", [0.0, 0.0, 0.0])

        # 初始位置 (最大位移处)
        position = [equilibrium[0] + amplitude, equilibrium[1], equilibrium[2]]

        # 初始速度 = 0
        velocity = [0, 0, 0]

        # 添加物体
        engine.add_body(
            shape="box",
            mass=mass,
            position=position,
            velocity=velocity,
            size=[0.5, 0.5, 0.5],
        )

        # 添加平衡点标记
        engine.add_body(
            shape="sphere",
            mass=0,
            position=equilibrium,
            size=[0.2],
            fixed=True,
        )

        return engine

    @staticmethod
    def create_free_fall(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建自由落体场景

        Args:
            params:
                mass: 质量 (kg)，默认 1.0
                height: 初始高度 (m)，默认 10.0
                gravity: 重力加速度 (m/s²)，默认 -9.81

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 参数默认值
        mass = params.get("mass", 1.0)
        height = params.get("height", 10.0)
        gravity = params.get("gravity", -9.81)

        # 设置重力
        engine.set_gravity([0, 0, gravity])

        # 添加物体
        engine.add_body(
            shape="sphere",
            mass=mass,
            position=[0, 0, height],
            velocity=[0, 0, 0],
            size=[0.5],
        )

        # 添加地面
        engine.add_body(
            shape="box",
            mass=0,
            position=[0, 0, -0.5],
            size=[10, 10, 1],
            fixed=True,
        )

        return engine

    @staticmethod
    def create_collision(params: Dict[str, Any]) -> PhysicsEngine:
        """
        创建碰撞场景

        Args:
            params:
                mass1: 物体1质量 (kg)，默认 1.0
                mass2: 物体2质量 (kg)，默认 1.0
                velocity1: 物体1初速度 (m/s)，默认 [2, 0, 0]
                velocity2: 物体2初速度 (m/s)，默认 [-2, 0, 0]
                position1: 物体1位置 (m)，默认 [-3, 0, 0]
                position2: 物体2位置 (m)，默认 [3, 0, 0]

        Returns:
            配置好的物理引擎
        """
        engine = PhysicsEngine()

        # 关闭重力
        engine.set_gravity([0, 0, 0])

        # 参数默认值
        mass1 = params.get("mass1", 1.0)
        mass2 = params.get("mass2", 1.0)
        velocity1 = params.get("velocity1", [2.0, 0, 0])
        velocity2 = params.get("velocity2", [-2.0, 0, 0])
        position1 = params.get("position1", [-3.0, 0, 0])
        position2 = params.get("position2", [3.0, 0, 0])

        # 添加物体1 (蓝色)
        engine.add_body(
            shape="sphere",
            mass=mass1,
            position=position1,
            velocity=velocity1,
            size=[0.5],
        )

        # 添加物体2 (红色)
        engine.add_body(
            shape="sphere",
            mass=mass2,
            position=position2,
            velocity=velocity2,
            size=[0.5],
        )

        return engine
