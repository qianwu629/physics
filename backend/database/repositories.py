"""
数据访问层 (Repositories)

提供各类模型的数据库 CRUD 操作。
"""

from typing import List, Optional
from sqlalchemy import select, func, delete
from sqlalchemy.ext.asyncio import AsyncSession
from .models import SceneModel, UserModel, SimulationModel, SimulationDataModel, SimulationConfigModel


class SceneRepository:
    """场景数据访问类"""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_all(self, is_preset: Optional[bool] = None) -> List[SceneModel]:
        """
        获取所有场景

        Args:
            is_preset: 是否为预设场景，None 表示获取所有

        Returns:
            场景列表
        """
        query = select(SceneModel)
        if is_preset is not None:
            query = query.where(SceneModel.is_preset == is_preset)
        query = query.order_by(SceneModel.category, SceneModel.name)

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_by_id(self, scene_id: str) -> Optional[SceneModel]:
        """
        根据 ID 获取场景

        Args:
            scene_id: 场景 ID

        Returns:
            场景对象，不存在返回 None
        """
        result = await self.db.execute(
            select(SceneModel).where(SceneModel.scene_id == scene_id)
        )
        return result.scalar_one_or_none()

    async def get_by_category(self, category: str) -> List[SceneModel]:
        """
        根据类别获取场景

        Args:
            category: 场景类别

        Returns:
            场景列表
        """
        result = await self.db.execute(
            select(SceneModel)
            .where(SceneModel.category == category)
            .order_by(SceneModel.name)
        )
        return list(result.scalars().all())

    async def create(self, scene: SceneModel) -> SceneModel:
        """
        创建场景

        Args:
            scene: 场景对象

        Returns:
            创建的场景对象
        """
        self.db.add(scene)
        await self.db.commit()
        await self.db.refresh(scene)
        return scene

    async def update(self, scene_id: str, updates: dict) -> Optional[SceneModel]:
        """
        更新场景

        Args:
            scene_id: 场景 ID
            updates: 更新字段字典

        Returns:
            更新后的场景对象，不存在返回 None
        """
        scene = await self.get_by_id(scene_id)
        if not scene:
            return None

        for key, value in updates.items():
            if hasattr(scene, key):
                setattr(scene, key, value)

        await self.db.commit()
        await self.db.refresh(scene)
        return scene

    async def delete(self, scene_id: str) -> bool:
        """
        删除场景

        Args:
            scene_id: 场景 ID

        Returns:
            是否删除成功
        """
        scene = await self.get_by_id(scene_id)
        if not scene:
            return False

        await self.db.delete(scene)
        await self.db.commit()
        return True

    async def exists(self, scene_id: str) -> bool:
        """
        检查场景是否存在

        Args:
            scene_id: 场景 ID

        Returns:
            是否存在
        """
        result = await self.db.execute(
            select(SceneModel.scene_id)
            .where(SceneModel.scene_id == scene_id)
            .limit(1)
        )
        return result.scalar_one_or_none() is not None


class UserRepository:
    """用户数据访问类"""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, user_id: int) -> Optional[UserModel]:
        """根据 ID 获取用户"""
        result = await self.db.execute(
            select(UserModel).where(UserModel.id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_by_username(self, username: str) -> Optional[UserModel]:
        """根据用户名获取用户"""
        result = await self.db.execute(
            select(UserModel).where(UserModel.username == username)
        )
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[UserModel]:
        """根据邮箱获取用户"""
        result = await self.db.execute(
            select(UserModel).where(UserModel.email == email)
        )
        return result.scalar_one_or_none()

    async def create(self, user: UserModel) -> UserModel:
        """创建用户"""
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update(self, user_id: int, updates: dict) -> Optional[UserModel]:
        """更新用户"""
        user = await self.get_by_id(user_id)
        if not user:
            return None

        for key, value in updates.items():
            if hasattr(user, key):
                setattr(user, key, value)

        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def delete(self, user_id: int) -> bool:
        """删除用户"""
        user = await self.get_by_id(user_id)
        if not user:
            return False

        await self.db.delete(user)
        await self.db.commit()
        return True


class SimulationRepository:
    """仿真实例数据访问类"""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, simulation_id: str) -> Optional[SimulationModel]:
        """根据 ID 获取仿真"""
        result = await self.db.execute(
            select(SimulationModel).where(SimulationModel.simulation_id == simulation_id)
        )
        return result.scalar_one_or_none()

    async def get_by_user(self, user_id: int, status: Optional[str] = None) -> List[SimulationModel]:
        """获取用户的仿真列表"""
        query = select(SimulationModel).where(SimulationModel.user_id == user_id)
        if status:
            query = query.where(SimulationModel.status == status)
        query = query.order_by(SimulationModel.created_at.desc())

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_by_scene(self, scene_id: str, status: Optional[str] = None) -> List[SimulationModel]:
        """获取场景的仿真列表"""
        query = select(SimulationModel).where(SimulationModel.scene_id == scene_id)
        if status:
            query = query.where(SimulationModel.status == status)
        query = query.order_by(SimulationModel.created_at.desc())

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def create(self, simulation: SimulationModel) -> SimulationModel:
        """创建仿真"""
        self.db.add(simulation)
        await self.db.commit()
        await self.db.refresh(simulation)
        return simulation

    async def update(self, simulation_id: str, updates: dict) -> Optional[SimulationModel]:
        """更新仿真"""
        simulation = await self.get_by_id(simulation_id)
        if not simulation:
            return None

        for key, value in updates.items():
            if hasattr(simulation, key):
                setattr(simulation, key, value)

        await self.db.commit()
        await self.db.refresh(simulation)
        return simulation

    async def delete(self, simulation_id: str) -> bool:
        """删除仿真"""
        simulation = await self.get_by_id(simulation_id)
        if not simulation:
            return False

        await self.db.delete(simulation)
        await self.db.commit()
        return True

    async def count_by_status(self, status: str) -> int:
        """统计指定状态的仿真数量"""
        result = await self.db.execute(
            select(func.count(SimulationModel.id))
            .where(SimulationModel.status == status)
        )
        return result.scalar() or 0


class SimulationDataRepository:
    """仿真数据访问类（时序数据）"""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(self, data: SimulationDataModel) -> SimulationDataModel:
        """创建仿真数据记录"""
        self.db.add(data)
        await self.db.commit()
        await self.db.refresh(data)
        return data

    async def batch_create(self, data_list: List[SimulationDataModel]) -> None:
        """批量创建仿真数据记录"""
        self.db.add_all(data_list)
        await self.db.commit()

    async def get_by_simulation(
        self,
        simulation_id: str,
        start_tick: Optional[int] = None,
        end_tick: Optional[int] = None,
        limit: int = 1000,
    ) -> List[SimulationDataModel]:
        """获取仿真的时序数据"""
        query = select(SimulationDataModel).where(
            SimulationDataModel.simulation_id == simulation_id
        )

        if start_tick is not None:
            query = query.where(SimulationDataModel.tick >= start_tick)
        if end_tick is not None:
            query = query.where(SimulationDataModel.tick <= end_tick)

        query = query.order_by(SimulationDataModel.tick).limit(limit)

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_by_body(
        self,
        body_id: str,
        start_time: Optional[float] = None,
        end_time: Optional[float] = None,
        limit: int = 1000,
    ) -> List[SimulationDataModel]:
        """获取物体的时序数据"""
        query = select(SimulationDataModel).where(
            SimulationDataModel.body_id == body_id
        )

        if start_time is not None:
            query = query.where(SimulationDataModel.time >= start_time)
        if end_time is not None:
            query = query.where(SimulationDataModel.time <= end_time)

        query = query.order_by(SimulationDataModel.time).limit(limit)

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def delete_by_simulation(self, simulation_id: str) -> int:
        """删除仿真的所有数据"""
        result = await self.db.execute(
            delete(SimulationDataModel).where(
                SimulationDataModel.simulation_id == simulation_id
            )
        )
        await self.db.commit()
        return result.rowcount

    async def count_by_simulation(self, simulation_id: str) -> int:
        """统计仿真的数据记录数量"""
        result = await self.db.execute(
            select(func.count(SimulationDataModel.id))
            .where(SimulationDataModel.simulation_id == simulation_id)
        )
        return result.scalar() or 0


class SimulationConfigRepository:
    """仿真配置数据访问类"""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_simulation(self, simulation_id: str) -> List[SimulationConfigModel]:
        """获取仿真的配置历史"""
        result = await self.db.execute(
            select(SimulationConfigModel)
            .where(SimulationConfigModel.simulation_id == simulation_id)
            .order_by(SimulationConfigModel.updated_at.desc())
        )
        return list(result.scalars().all())

    async def create(self, config: SimulationConfigModel) -> SimulationConfigModel:
        """创建配置记录"""
        self.db.add(config)
        await self.db.commit()
        await self.db.refresh(config)
        return config

    async def delete_by_simulation(self, simulation_id: str) -> int:
        """删除仿真的所有配置"""
        result = await self.db.execute(
            delete(SimulationConfigModel).where(
                SimulationConfigModel.simulation_id == simulation_id
            )
        )
        await self.db.commit()
        return result.rowcount
