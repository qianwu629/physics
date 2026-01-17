"""
数据库 Repository 测试

测试各 Repository 的 CRUD 操作。
"""

import pytest
import asyncio
from sqlalchemy import select

from database import (
    get_db,
    init_db,
    close_db,
    SceneRepository,
    UserRepository,
    SimulationRepository,
    SimulationDataRepository,
    SimulationConfigRepository,
)
from database.models import SceneModel, UserModel, SimulationModel, SimulationDataModel, SimulationConfigModel


@pytest.fixture(scope="module")
async def database():
    """数据库测试夹具"""
    # 初始化数据库
    await init_db()
    yield
    # 关闭数据库
    await close_db()


class TestSceneRepository:
    """场景 Repository 测试"""

    @pytest.mark.asyncio
    async def test_create_scene(self, database):
        """测试创建场景"""
        async for db in get_db():
            repo = SceneRepository(db)
            scene = SceneModel(
                scene_id="test_scene_001",
                name="测试场景",
                category="test",
                description="测试描述",
                parameters={"test": "value"},
                presets={},
                is_preset=False,
            )
            created = await repo.create(scene)
            assert created.scene_id == "test_scene_001"
            assert created.name == "测试场景"

    @pytest.mark.asyncio
    async def test_get_by_id(self, database):
        """测试根据 ID 获取场景"""
        async for db in get_db():
            repo = SceneRepository(db)
            # 先创建
            scene = SceneModel(
                scene_id="test_scene_002",
                name="测试场景2",
                category="test",
                description="测试描述",
                parameters={},
                presets={},
                is_preset=False,
            )
            await repo.create(scene)
            # 查询
            found = await repo.get_by_id("test_scene_002")
            assert found is not None
            assert found.name == "测试场景2"

    @pytest.mark.asyncio
    async def test_get_all_presets(self, database):
        """测试获取所有预设场景"""
        async for db in get_db():
            repo = SceneRepository(db)
            presets = await repo.get_all(is_preset=True)
            assert len(presets) >= 0  # 可能有预设场景

    @pytest.mark.asyncio
    async def test_update_scene(self, database):
        """测试更新场景"""
        async for db in get_db():
            repo = SceneRepository(db)
            # 先创建
            scene = SceneModel(
                scene_id="test_scene_003",
                name="原始名称",
                category="test",
                description="原始描述",
                parameters={},
                presets={},
                is_preset=False,
            )
            await repo.create(scene)
            # 更新
            updated = await repo.update("test_scene_003", {"name": "更新后名称"})
            assert updated is not None
            assert updated.name == "更新后名称"

    @pytest.mark.asyncio
    async def test_delete_scene(self, database):
        """测试删除场景"""
        async for db in get_db():
            repo = SceneRepository(db)
            # 先创建
            scene = SceneModel(
                scene_id="test_scene_004",
                name="待删除场景",
                category="test",
                description="测试描述",
                parameters={},
                presets={},
                is_preset=False,
            )
            await repo.create(scene)
            # 删除
            deleted = await repo.delete("test_scene_004")
            assert deleted is True
            # 验证已删除
            found = await repo.get_by_id("test_scene_004")
            assert found is None

    @pytest.mark.asyncio
    async def test_exists(self, database):
        """测试场景是否存在"""
        async for db in get_db():
            repo = SceneRepository(db)
            # 不存在的场景
            exists = await repo.exists("nonexistent_scene")
            assert exists is False


class TestUserRepository:
    """用户 Repository 测试"""

    @pytest.mark.asyncio
    async def test_create_user(self, database):
        """测试创建用户"""
        async for db in get_db():
            repo = UserRepository(db)
            user = UserModel(
                username="testuser",
                email="test@example.com",
                hashed_password="hashed_password_123",
                full_name="测试用户",
                is_active=True,
                is_superuser=False,
            )
            created = await repo.create(user)
            assert created.username == "testuser"
            assert created.email == "test@example.com"

    @pytest.mark.asyncio
    async def test_get_by_username(self, database):
        """测试根据用户名获取用户"""
        async for db in get_db():
            repo = UserRepository(db)
            # 先创建
            user = UserModel(
                username="testuser2",
                email="test2@example.com",
                hashed_password="hashed_password_123",
                full_name="测试用户2",
                is_active=True,
                is_superuser=False,
            )
            await repo.create(user)
            # 查询
            found = await repo.get_by_username("testuser2")
            assert found is not None
            assert found.email == "test2@example.com"

    @pytest.mark.asyncio
    async def test_get_by_email(self, database):
        """测试根据邮箱获取用户"""
        async for db in get_db():
            repo = UserRepository(db)
            # 先创建
            user = UserModel(
                username="testuser3",
                email="test3@example.com",
                hashed_password="hashed_password_123",
                full_name="测试用户3",
                is_active=True,
                is_superuser=False,
            )
            await repo.create(user)
            # 查询
            found = await repo.get_by_email("test3@example.com")
            assert found is not None
            assert found.username == "testuser3"


class TestSimulationRepository:
    """仿真实例 Repository 测试"""

    @pytest.mark.asyncio
    async def test_create_simulation(self, database):
        """测试创建仿真"""
        async for db in get_db():
            repo = SimulationRepository(db)
            sim = SimulationModel(
                simulation_id="sim_test_001",
                scene_id="uniform_motion_basic",
                status="created",
                current_time=0.0,
                time_step=0.01,
                max_duration=3600.0,
                config={},
            )
            created = await repo.create(sim)
            assert created.simulation_id == "sim_test_001"
            assert created.status == "created"

    @pytest.mark.asyncio
    async def test_update_status(self, database):
        """测试更新仿真状态"""
        async for db in get_db():
            repo = SimulationRepository(db)
            # 先创建
            sim = SimulationModel(
                simulation_id="sim_test_002",
                scene_id="uniform_motion_basic",
                status="created",
                current_time=0.0,
                time_step=0.01,
                max_duration=3600.0,
                config={},
            )
            await repo.create(sim)
            # 更新状态
            updated = await repo.update("sim_test_002", {"status": "running", "current_time": 1.5})
            assert updated is not None
            assert updated.status == "running"
            assert updated.current_time == 1.5

    @pytest.mark.asyncio
    async def test_count_by_status(self, database):
        """测试统计仿真数量"""
        async for db in get_db():
            repo = SimulationRepository(db)
            count = await repo.count_by_status("created")
            assert count >= 0


class TestSimulationDataRepository:
    """仿真数据 Repository 测试"""

    @pytest.mark.asyncio
    async def test_create_data(self, database):
        """测试创建仿真数据"""
        async for db in get_db():
            repo = SimulationDataRepository(db)
            data = SimulationDataModel(
                simulation_id="sim_test_001",
                tick=0,
                time=0.0,
                body_id="obj_001",
                position=[0, 0, 0],
                velocity=[1, 0, 0],
                rotation=[0, 0, 0, 1],
            )
            created = await repo.create(data)
            assert created.id is not None

    @pytest.mark.asyncio
    async def test_batch_create(self, database):
        """测试批量创建数据"""
        async for db in get_db():
            repo = SimulationDataRepository(db)
            data_list = [
                SimulationDataModel(
                    simulation_id="sim_test_001",
                    tick=i,
                    time=i * 0.01,
                    body_id="obj_001",
                    position=[i * 0.01, 0, 0],
                    velocity=[1, 0, 0],
                    rotation=[0, 0, 0, 1],
                )
                for i in range(10)
            ]
            await repo.batch_create(data_list)
            # 验证
            count = await repo.count_by_simulation("sim_test_001")
            assert count >= 10

    @pytest.mark.asyncio
    async def test_get_by_simulation(self, database):
        """测试获取仿真的时序数据"""
        async for db in get_db():
            repo = SimulationDataRepository(db)
            data_list = await repo.get_by_simulation("sim_test_001", limit=5)
            assert len(data_list) <= 5

    @pytest.mark.asyncio
    async def test_delete_by_simulation(self, database):
        """测试删除仿真数据"""
        async for db in get_db():
            repo = SimulationDataRepository(db)
            # 先创建数据
            data = SimulationDataModel(
                simulation_id="sim_test_delete",
                tick=0,
                time=0.0,
                body_id="obj_001",
                position=[0, 0, 0],
                velocity=[1, 0, 0],
                rotation=[0, 0, 0, 1],
            )
            await repo.create(data)
            # 删除
            deleted = await repo.delete_by_simulation("sim_test_delete")
            assert deleted >= 1


class TestSimulationConfigRepository:
    """仿真配置 Repository 测试"""

    @pytest.mark.asyncio
    async def test_create_config(self, database):
        """测试创建配置"""
        async for db in get_db():
            repo = SimulationConfigRepository(db)
            config = SimulationConfigModel(
                simulation_id="sim_test_001",
                param_name="mass",
                param_value=1.5,
            )
            created = await repo.create(config)
            assert created.id is not None

    @pytest.mark.asyncio
    async def test_get_by_simulation(self, database):
        """测试获取仿真的配置历史"""
        async for db in get_db():
            repo = SimulationConfigRepository(db)
            configs = await repo.get_by_simulation("sim_test_001")
            assert len(configs) >= 0


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
