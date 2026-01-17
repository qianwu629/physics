"""
数据库初始化脚本

创建数据库表并插入种子数据。
"""

import asyncio
from sqlalchemy import select
from .models import UserModel, SceneModel, SimulationModel
from .session import init_db, get_db


async def create_admin_user() -> None:
    """创建管理员用户"""
    async for db in get_db():
        # 检查管理员是否已存在
        result = await db.execute(
            select(UserModel).where(UserModel.username == "admin")
        )
        existing_admin = result.scalar_one_or_none()

        if existing_admin:
            print("[INFO] 管理员用户已存在")
            return

        # 创建管理员用户
        try:
            from passlib.context import CryptContext
            pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        except ImportError:
            print("[WARN] passlib 未安装，使用简单密码哈希")
            import hashlib
            def simple_hash(password: str) -> str:
                return hashlib.sha256(password.encode()).hexdigest()
            pwd_context = None

        admin = UserModel(
            username="admin",
            email="admin@physis3.local",
            hashed_password=pwd_context.hash("admin123") if pwd_context else simple_hash("admin123"),
            full_name="系统管理员",
            is_active=True,
            is_superuser=True,
        )
        db.add(admin)
        await db.commit()
        print("[OK] 管理员用户已创建 (用户名: admin, 密码: admin123)")


async def create_preset_scenes() -> None:
    """创建预设场景"""
    async for db in get_db():
        # 检查预设场景是否已存在
        result = await db.execute(
            select(SceneModel).where(SceneModel.is_preset == True)
        )
        existing_scenes = result.scalars().all()

        if existing_scenes:
            print(f"[INFO] 预设场景已存在 ({len(existing_scenes)} 个)")
            return

        # 预设场景数据
        preset_scenes = [
            {
                "scene_id": "uniform_motion_basic",
                "name": "匀速直线运动 - 基础",
                "category": "uniform_motion",
                "description": "物体在水平面上做匀速直线运动，无外力作用。",
                "parameters": {
                    "velocity": [2, 0, 0],
                    "gravity": 0,
                    "mass": 1.0,
                },
                "presets": {},
                "is_preset": True,
            },
            {
                "scene_id": "uniform_acceleration_basic",
                "name": "匀变速直线运动 - 基础",
                "category": "uniform_acceleration",
                "description": "物体在恒定力作用下做匀加速直线运动。",
                "parameters": {
                    "force": [5, 0, 0],
                    "mass": 1.0,
                    "gravity": 0,
                },
                "presets": {},
                "is_preset": True,
            },
            {
                "scene_id": "projectile_motion_basic",
                "name": "抛体运动 - 平抛",
                "category": "projectile_motion",
                "description": "物体水平抛出，在重力作用下做抛体运动。",
                "parameters": {
                    "velocity": [5, 0, 0],
                    "gravity": 9.81,
                    "mass": 1.0,
                },
                "presets": {},
                "is_preset": True,
            },
            {
                "scene_id": "circular_motion_basic",
                "name": "圆周运动 - 水平圆周",
                "category": "circular_motion",
                "description": "物体在水平面上做匀速圆周运动。",
                "parameters": {
                    "radius": 2.0,
                    "angular_velocity": 1.0,
                    "gravity": 9.81,
                },
                "presets": {},
                "is_preset": True,
            },
            {
                "scene_id": "harmonic_motion_basic",
                "name": "简谐运动 - 弹簧振子",
                "category": "harmonic_motion",
                "description": "物体在弹簧回复力作用下做简谐振动。",
                "parameters": {
                    "spring_constant": 10.0,
                    "mass": 1.0,
                    "gravity": 9.81,
                },
                "presets": {},
                "is_preset": True,
            },
            {
                "scene_id": "em_uniform_electric",
                "name": "电磁场 - 匀强电场",
                "category": "electromagnetic",
                "description": "带电粒子在匀强电场中运动。",
                "parameters": {
                    "charge": 1.0,
                    "mass": 1.0,
                    "E": [10, 0, 0],
                },
                "presets": {},
                "is_preset": True,
            },
        ]

        for scene_data in preset_scenes:
            scene = SceneModel(**scene_data)
            db.add(scene)

        await db.commit()
        print(f"[OK] 预设场景已创建 ({len(preset_scenes)} 个)")


async def main() -> None:
    """主初始化流程"""
    print("=" * 50)
    print("Physis 3 数据库初始化")
    print("=" * 50)

    # 初始化数据库（创建表）
    print("\n[1/3] 初始化数据库...")
    await init_db()
    print("[OK] 数据库表已创建")

    # 创建管理员用户
    print("\n[2/3] 创建管理员用户...")
    await create_admin_user()

    # 创建预设场景
    print("\n[3/3] 创建预设场景...")
    await create_preset_scenes()

    print("\n" + "=" * 50)
    print("数据库初始化完成！")
    print("=" * 50)


if __name__ == "__main__":
    asyncio.run(main())
