"""
场景管理 API

集成 negotiate 模块协议
"""

from fastapi import APIRouter, HTTPException, status
from typing import List, Optional

# 使用 negotiate 模块的 schemas
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '../../negotiate'))
from schemas import (
    SceneSummary,
    SceneDetail,
    ScenePreset,
    ParameterDef,
    SceneCategory,
    create_success_response,
    create_error_response,
    ErrorCode,
)

router = APIRouter()

# ============================================================================
# 场景数据存储（临时实现，生产环境使用 MySQL）
# ============================================================================

# 预设场景数据
PRESET_SCENES: List[SceneDetail] = [
    # 匀速直线运动
    {
        "id": "uniform_motion_basic",
        "name": "匀速直线运动 - 基础场景",
        "category": SceneCategory.MECHANICS,
        "description": "物体在无外力作用下做匀速直线运动",
        "parameters": [
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "物体质量"
            },
            {
                "name": "velocity",
                "type": "vector",
                "default": [1, 0, 0],
                "description": "初始速度向量 [vx, vy, vz] (m/s)"
            }
        ],
        "presets": [
            {
                "id": "uniform_motion_preset_1",
                "name": "标准匀速运动",
                "description": "质量 1kg，初速度 1m/s",
                "config": {"mass": 1.0, "velocity": [1, 0, 0]}
            },
            {
                "id": "uniform_motion_preset_2",
                "name": "高速匀速运动",
                "description": "质量 1kg，初速度 10m/s",
                "config": {"mass": 1.0, "velocity": [10, 0, 0]}
            },
            {
                "id": "uniform_motion_preset_3",
                "name": "大质量匀速运动",
                "description": "质量 10kg，初速度 2m/s",
                "config": {"mass": 10.0, "velocity": [2, 0, 0]}
            }
        ]
    },
    # 匀变速直线运动
    {
        "id": "uniform_acceleration_basic",
        "name": "匀变速直线运动 - 基础场景",
        "category": SceneCategory.MECHANICS,
        "description": "物体在恒定外力作用下做匀加速运动",
        "parameters": [
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "物体质量"
            },
            {
                "name": "acceleration",
                "type": "vector",
                "default": [2, 0, 0],
                "description": "加速度向量 [ax, ay, az] (m/s²)"
            },
            {
                "name": "velocity",
                "type": "vector",
                "default": [0, 0, 0],
                "description": "初始速度向量 [vx, vy, vz] (m/s)"
            }
        ],
        "presets": [
            {
                "id": "uniform_acc_preset_1",
                "name": "标准匀加速运动",
                "description": "质量 1kg，加速度 2m/s²",
                "config": {"mass": 1.0, "acceleration": [2, 0, 0], "velocity": [0, 0, 0]}
            },
            {
                "id": "uniform_acc_preset_2",
                "name": "高加速度运动",
                "description": "质量 1kg，加速度 5m/s²",
                "config": {"mass": 1.0, "acceleration": [5, 0, 0], "velocity": [0, 0, 0]}
            },
            {
                "id": "uniform_acc_preset_3",
                "name": "初速度匀加速",
                "description": "质量 1kg，初速度 2m/s，加速度 2m/s²",
                "config": {"mass": 1.0, "acceleration": [2, 0, 0], "velocity": [2, 0, 0]}
            },
            {
                "id": "uniform_acc_preset_4",
                "name": "斜向上加速",
                "description": "质量 1kg，斜向加速度",
                "config": {"mass": 1.0, "acceleration": [2, 1, 0], "velocity": [0, 2, 0]}
            }
        ]
    },
    # 抛体运动
    {
        "id": "projectile_motion_basic",
        "name": "抛体运动 - 基础场景",
        "category": SceneCategory.MECHANICS,
        "description": "物体以一定角度抛出后的运动轨迹",
        "parameters": [
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "物体质量"
            },
            {
                "name": "velocity",
                "type": "vector",
                "default": [10, 15, 0],
                "description": "抛出速度向量 [vx, vy, vz] (m/s)"
            },
            {
                "name": "gravity",
                "type": "number",
                "default": 9.81,
                "min": 0,
                "max": 20,
                "step": 0.1,
                "unit": "m/s²",
                "description": "重力加速度"
            }
        ],
        "presets": [
            {
                "id": "projectile_preset_1",
                "name": "标准抛体运动",
                "description": "水平 10m/s，竖直 15m/s",
                "config": {"mass": 1.0, "velocity": [10, 15, 0], "gravity": 9.81}
            },
            {
                "id": "projectile_preset_2",
                "name": "高抛抛体",
                "description": "水平 5m/s，竖直 20m/s",
                "config": {"mass": 1.0, "velocity": [5, 20, 0], "gravity": 9.81}
            },
            {
                "id": "projectile_preset_3",
                "name": "平抛运动",
                "description": "水平 15m/s，无竖直初速度",
                "config": {"mass": 1.0, "velocity": [15, 0, 0], "gravity": 9.81}
            }
        ]
    },
    # 圆周运动
    {
        "id": "circular_motion_basic",
        "name": "圆周运动 - 基础场景",
        "category": SceneCategory.MECHANICS,
        "description": "物体绕固定中心点做圆周运动",
        "parameters": [
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "物体质量"
            },
            {
                "name": "radius",
                "type": "number",
                "default": 2.0,
                "min": 0.5,
                "max": 10,
                "unit": "m",
                "description": "圆周半径"
            },
            {
                "name": "angular_velocity",
                "type": "number",
                "default": 3.14,
                "min": 0.1,
                "max": 10,
                "unit": "rad/s",
                "description": "角速度"
            }
        ],
        "presets": [
            {
                "id": "circular_preset_1",
                "name": "标准圆周运动",
                "description": "半径 2m，角速度 π rad/s",
                "config": {"mass": 1.0, "radius": 2.0, "angular_velocity": 3.14}
            },
            {
                "id": "circular_preset_2",
                "name": "高速圆周运动",
                "description": "半径 1m，角速度 2π rad/s",
                "config": {"mass": 1.0, "radius": 1.0, "angular_velocity": 6.28}
            },
            {
                "id": "circular_preset_3",
                "name": "大半径圆周",
                "description": "半径 5m，角速度 π/2 rad/s",
                "config": {"mass": 1.0, "radius": 5.0, "angular_velocity": 1.57}
            }
        ]
    },
    # 简谐运动
    {
        "id": "harmonic_motion_basic",
        "name": "简谐运动 - 基础场景",
        "category": SceneCategory.MECHANICS,
        "description": "物体在弹性力作用下做简谐振动",
        "parameters": [
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "物体质量"
            },
            {
                "name": "spring_constant",
                "type": "number",
                "default": 50.0,
                "min": 1,
                "max": 500,
                "unit": "N/m",
                "description": "弹簧系数 k"
            },
            {
                "name": "amplitude",
                "type": "number",
                "default": 2.0,
                "min": 0.1,
                "max": 10,
                "unit": "m",
                "description": "振幅"
            }
        ],
        "presets": [
            {
                "id": "harmonic_preset_1",
                "name": "标准简谐运动",
                "description": "质量 1kg，弹簧系数 50N/m",
                "config": {"mass": 1.0, "spring_constant": 50.0, "amplitude": 2.0}
            },
            {
                "id": "harmonic_preset_2",
                "name": "硬弹簧简谐运动",
                "description": "质量 1kg，弹簧系数 100N/m",
                "config": {"mass": 1.0, "spring_constant": 100.0, "amplitude": 1.5}
            },
            {
                "id": "harmonic_preset_3",
                "name": "大幅简谐振动",
                "description": "质量 2kg，弹簧系数 30N/m，振幅 3m",
                "config": {"mass": 2.0, "spring_constant": 30.0, "amplitude": 3.0}
            }
        ]
    },
    # 电磁场运动
    {
        "id": "electromagnetic_lorentz",
        "name": "洛伦兹力 - 回旋运动",
        "category": SceneCategory.ELECTROMAGNETICS,
        "description": "带电粒子在磁场中的回旋运动",
        "parameters": [
            {
                "name": "charge",
                "type": "number",
                "default": 1.0,
                "min": -10,
                "max": 10,
                "unit": "C",
                "description": "电荷量"
            },
            {
                "name": "mass",
                "type": "number",
                "default": 1.0,
                "min": 0.1,
                "max": 100,
                "unit": "kg",
                "description": "粒子质量"
            },
            {
                "name": "B_field",
                "type": "vector",
                "default": [0, 0, 0.01],
                "description": "磁感应强度 [Bx, By, Bz] (T)"
            },
            {
                "name": "velocity",
                "type": "vector",
                "default": [10, 0, 0],
                "description": "初始速度向量 [vx, vy, vz] (m/s)"
            }
        ],
        "presets": [
            {
                "id": "em_preset_1",
                "name": "标准回旋运动",
                "description": "电荷 1C，磁场 0.01T，速度 10m/s",
                "config": {"charge": 1.0, "mass": 1.0, "B_field": [0, 0, 0.01], "velocity": [10, 0, 0]}
            },
            {
                "id": "em_preset_2",
                "name": "强磁场回旋",
                "description": "电荷 1C，磁场 0.05T，速度 5m/s",
                "config": {"charge": 1.0, "mass": 1.0, "B_field": [0, 0, 0.05], "velocity": [5, 0, 0]}
            },
            {
                "id": "em_preset_3",
                "name": "组合场螺旋运动",
                "description": "电场 + 磁场，粒子做螺旋运动",
                "config": {"charge": 1.0, "mass": 1.0, "E_field": [0, 10, 0], "B_field": [0, 0, 0.01], "velocity": [10, 0, 0]}
            }
        ]
    },
]

# 用户自定义场景（临时存储）
_custom_scenes: dict = {}

# ============================================================================
# API 端点
# ============================================================================

@router.get("/scenes")
async def get_scenes() -> dict:
    """
    获取所有场景列表

    Returns:
        包含所有场景摘要的响应
    """
    scenes = [
        {
            "id": scene["id"],
            "name": scene["name"],
            "category": scene["category"],
            "description": scene["description"]
        }
        for scene in PRESET_SCENES
    ]

    # 添加用户自定义场景
    for scene in _custom_scenes.values():
        scenes.append({
            "id": scene["id"],
            "name": scene["name"],
            "category": scene["category"],
            "description": scene["description"]
        })

    return create_success_response({"scenes": scenes})


@router.get("/scenes/{scene_id}")
async def get_scene(scene_id: str) -> dict:
    """
    获取场景详情

    Args:
        scene_id: 场景 ID

    Returns:
        场景详情响应
    """
    # 查找预设场景
    scene = next((s for s in PRESET_SCENES if s["id"] == scene_id), None)

    # 查找自定义场景
    if not scene:
        scene = _custom_scenes.get(scene_id)

    if not scene:
        return create_error_response(
            ErrorCode.SCENE_NOT_FOUND,
            f"场景 {scene_id} 不存在"
        )

    return create_success_response({"scene": scene})


@router.get("/scenes/{scene_id}/presets")
async def get_scene_presets(scene_id: str) -> dict:
    """
    获取场景的预设配置列表

    Args:
        scene_id: 场景 ID

    Returns:
        预设场景列表
    """
    scene = next((s for s in PRESET_SCENES if s["id"] == scene_id), None)

    if not scene:
        scene = _custom_scenes.get(scene_id)

    if not scene:
        return create_error_response(
            ErrorCode.SCENE_NOT_FOUND,
            f"场景 {scene_id} 不存在"
        )

    return create_success_response({"presets": scene["presets"]})


@router.post("/scenes")
async def create_scene(request: dict) -> dict:
    """
    创建自定义场景

    Args:
        request: 创建场景请求

    Returns:
        创建的场景响应
    """
    import time
    import uuid

    scene_id = f"custom_{uuid.uuid4().hex[:8]}"

    # 验证必需字段
    if "name" not in request or "category" not in request:
        return create_error_response(
            ErrorCode.INVALID_REQUEST,
            "缺少必需字段: name, category"
        )

    scene = {
        "id": scene_id,
        "name": request["name"],
        "category": request.get("category", SceneCategory.MECHANICS),
        "description": request.get("description", ""),
        "parameters": request.get("parameters", []),
        "presets": request.get("presets", []),
        "created_at": time.time()
    }

    _custom_scenes[scene_id] = scene

    return create_success_response({
        "scene_id": scene_id,
        "scene": scene
    })


@router.put("/scenes/{scene_id}")
async def update_scene(scene_id: str, request: dict) -> dict:
    """
    更新场景

    Args:
        scene_id: 场景 ID
        request: 更新请求

    Returns:
        更新后的场景响应
    """
    if scene_id not in _custom_scenes:
        return create_error_response(
            ErrorCode.SCENE_NOT_FOUND,
            f"场景 {scene_id} 不存在"
        )

    scene = _custom_scenes[scene_id]

    # 更新字段
    if "name" in request:
        scene["name"] = request["name"]
    if "description" in request:
        scene["description"] = request["description"]
    if "parameters" in request:
        scene["parameters"] = request["parameters"]
    if "presets" in request:
        scene["presets"] = request["presets"]

    import time
    scene["updated_at"] = time.time()

    return create_success_response({"scene": scene})


@router.delete("/scenes/{scene_id}")
async def delete_scene(scene_id: str) -> dict:
    """
    删除场景

    Args:
        scene_id: 场景 ID

    Returns:
        删除结果响应
    """
    if scene_id not in _custom_scenes:
        return create_error_response(
            ErrorCode.SCENE_NOT_FOUND,
            f"场景 {scene_id} 不存在"
        )

    del _custom_scenes[scene_id]

    return create_success_response({"message": "场景已删除"})
