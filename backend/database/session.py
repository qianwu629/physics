"""
数据库会话管理

提供数据库会话的创建和管理功能。
"""

from typing import AsyncGenerator
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession
from .base import get_session_factory


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    获取数据库会话（FastAPI 依赖注入）

    Yields:
        AsyncSession: 数据库会话
    """
    session_factory = get_session_factory()
    async with session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """初始化数据库（创建表）"""
    from .base import create_tables
    await create_tables()


async def close_db() -> None:
    """关闭数据库连接"""
    from .base import close_engine
    await close_engine()
