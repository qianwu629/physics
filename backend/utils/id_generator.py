"""
ID 生成器

生成各种类型的唯一 ID
"""

import uuid
from typing import Optional


def generate_scene_id() -> str:
    """生成场景 ID"""
    return f"scene_{uuid.uuid4().hex[:12]}"


def generate_simulation_id() -> str:
    """生成仿真 ID"""
    return f"sim_{uuid.uuid4().hex[:12]}"


def generate_object_id() -> str:
    """生成物体 ID"""
    return f"obj_{uuid.uuid4().hex[:8]}"
