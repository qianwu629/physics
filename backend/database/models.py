"""
数据库模型定义

定义所有数据库表的 SQLAlchemy 模型。
"""

from typing import Optional, List
from datetime import datetime
from sqlalchemy import (
    String,
    Float,
    Integer,
    Boolean,
    JSON,
    DateTime,
    Text,
    ForeignKey,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from .base import Base


class UserModel(Base):
    """用户表"""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[Optional[str]] = mapped_column(String(100))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # 关系
    simulations: Mapped[List["SimulationModel"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    custom_scenes: Mapped[List["SceneModel"]] = relationship(
        back_populates="creator", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, username={self.username})>"


class SceneModel(Base):
    """场景表"""

    __tablename__ = "scenes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    scene_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text)
    parameters: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    presets: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    is_preset: Mapped[bool] = mapped_column(Boolean, default=False)  # 是否为预设场景
    creator_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # 关系
    creator: Mapped[Optional["UserModel"]] = relationship(back_populates="custom_scenes")
    simulations: Mapped[List["SimulationModel"]] = relationship(
        back_populates="scene", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Scene(id={self.id}, scene_id={self.scene_id}, name={self.name})>"


class SimulationModel(Base):
    """仿真实例表"""

    __tablename__ = "simulations"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    simulation_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    scene_id: Mapped[str] = mapped_column(String(50), ForeignKey("scenes.scene_id"), nullable=False, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="created", index=True)
    current_time: Mapped[float] = mapped_column(Float, default=0.0)
    time_step: Mapped[float] = mapped_column(Float, default=0.01)
    max_duration: Mapped[float] = mapped_column(Float, default=3600.0)
    config: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), server_default=func.now())
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # 关系
    user: Mapped[Optional["UserModel"]] = relationship(back_populates="simulations")
    scene: Mapped["SceneModel"] = relationship(back_populates="simulations")
    configs: Mapped[List["SimulationConfigModel"]] = relationship(
        back_populates="simulation", cascade="all, delete-orphan"
    )
    data_records: Mapped[List["SimulationDataModel"]] = relationship(
        back_populates="simulation", cascade="all, delete-orphan"
    )

    # 索引
    __table_args__ = (
        Index("ix_simulations_scene_status", "scene_id", "status"),
        Index("ix_simulations_user_status", "user_id", "status"),
    )

    def __repr__(self) -> str:
        return f"<Simulation(id={self.id}, simulation_id={self.simulation_id}, status={self.status})>"


class SimulationConfigModel(Base):
    """仿真配置历史表"""

    __tablename__ = "simulation_configs"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    simulation_id: Mapped[str] = mapped_column(
        String(50), ForeignKey("simulations.simulation_id"), nullable=False, index=True
    )
    param_name: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    param_value: Mapped[float | int | str | bool] = mapped_column(JSON, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # 关系
    simulation: Mapped["SimulationModel"] = relationship(back_populates="configs")

    def __repr__(self) -> str:
        return f"<SimulationConfig(id={self.id}, param_name={self.param_name})>"


class SimulationDataModel(Base):
    """仿真数据表（时序数据）"""

    __tablename__ = "simulation_data"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    simulation_id: Mapped[str] = mapped_column(
        String(50), ForeignKey("simulations.simulation_id"), nullable=False, index=True
    )
    tick: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    time: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    body_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    position: Mapped[List[float]] = mapped_column(JSON, nullable=False)  # [x, y, z]
    velocity: Mapped[List[float]] = mapped_column(JSON, nullable=False)  # [vx, vy, vz]
    rotation: Mapped[List[float]] = mapped_column(JSON, nullable=True)  # quaternion [w, x, y, z]
    angular_velocity: Mapped[List[float]] = mapped_column(JSON, nullable=True)  # [wx, wy, wz]
    created_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # 关系
    simulation: Mapped["SimulationModel"] = relationship(back_populates="data_records")

    # 索引
    __table_args__ = (
        Index("ix_simulation_data_sim_time", "simulation_id", "time"),
        Index("ix_simulation_data_sim_tick", "simulation_id", "tick"),
        Index("ix_simulation_data_body_time", "body_id", "time"),
    )

    def __repr__(self) -> str:
        return f"<SimulationData(id={self.id}, simulation_id={self.simulation_id}, tick={self.tick})>"
