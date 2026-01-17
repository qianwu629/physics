"""
配置管理

从环境变量加载配置，提供应用级配置对象
"""

import os
from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


def get_project_root() -> Path:
    """获取项目根目录"""
    return Path(__file__).parent.parent


class Settings(BaseSettings):
    """应用配置"""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # FastAPI 配置
    fastapi_host: str = "0.0.0.0"
    fastapi_port: int = 8001
    fastapi_reload: bool = True

    # Chrono 配置
    chrono_data_dir: Optional[str] = None
    chrono_sensor_shader_dir: Optional[str] = None

    # MongoDB 配置
    mongodb_url: str = "mongodb://localhost:27017/"
    mongodb_database: str = "physis_db"

    # Redis 配置
    redis_url: str = "redis://localhost:6379/0"

    # Celery 配置
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    # 仿真配置
    simulation_default_dt: float = 0.01
    simulation_max_duration: float = 3600.0

    @property
    def chrono_data_path(self) -> Path:
        """获取 Chrono 数据路径"""
        if self.chrono_data_dir:
            return Path(self.chrono_data_dir)
        # 默认路径
        return Path("C:/gitlab/builds/chrono/chrono_install_win64/data/")


# 全局配置实例
settings = Settings()
