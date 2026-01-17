"""
MongoDB 数据模型定义
"""

from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field
from bson import ObjectId


class PyObjectId(ObjectId):
    """Pydantic ObjectId 类型"""

    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")


class SceneModel(BaseModel):
    """场景数据模型"""
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    scene_id: str
    name: str
    type: str
    description: Optional[str] = None
    params: Dict[str, Any]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}


class SimulationModel(BaseModel):
    """仿真记录模型"""
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    simulation_id: str
    scene_id: str
    name: str
    status: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}


class SimulationDataModel(BaseModel):
    """仿真数据模型"""
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    simulation_id: str
    tick: int
    time: float
    objects: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}


__all__ = [
    "PyObjectId",
    "SceneModel",
    "SimulationModel",
    "SimulationDataModel",
]
