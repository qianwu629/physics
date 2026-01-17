"""
光学现象 API

物理原理:
- 反射定律: 入射角 = 反射角
- 折射定律 (斯涅尔定律): n₁sin(θ₁) = n₂sin(θ₂)
- 全反射临界角: θc = arcsin(n₂/n₁)
- 透镜成像公式: 1/f = 1/u + 1/v
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Literal
import math

router = APIRouter()


# ============== 数据模型 ==============

class ReflectionRequest(BaseModel):
    """光的反射参数"""
    incident_angle: float = Field(default=45.0, description="入射角 (度)", ge=0, le=89)
    surface_normal: List[float] = Field(default=[0, 1], description="表面法线向量 [nx, ny]")


class RefractionRequest(BaseModel):
    """光的折射参数"""
    incident_angle: float = Field(default=30.0, description="入射角 (度)", ge=0, le=89)
    n1: float = Field(default=1.0, description="入射介质折射率", ge=1.0, le=3.0)
    n2: float = Field(default=1.5, description="折射介质折射率", ge=1.0, le=3.0)


class TotalReflectionRequest(BaseModel):
    """全反射参数"""
    n1: float = Field(default=1.5, description="密介质折射率", ge=1.0, le=3.0)
    n2: float = Field(default=1.0, description="疏介质折射率", ge=1.0, le=3.0)
    incident_angle: float = Field(default=60.0, description="入射角 (度)", ge=0, le=89)


class LensImagingRequest(BaseModel):
    """透镜成像参数"""
    lens_type: Literal['convex', 'concave'] = Field(default='convex', description="透镜类型")
    focal_length: float = Field(default=10.0, description="焦距 (cm)，凸透镜为正，凹透镜为负", ge=-50, le=50)
    object_distance: float = Field(default=15.0, description="物距 (cm)", ge=1, le=200)
    object_height: float = Field(default=2.0, description="物体高度 (cm)", ge=0.1, le=20)


# ============== 计算函数 ==============

def calculate_reflection(request: ReflectionRequest) -> Dict:
    """
    计算光的反射

    反射定律: 入射角 = 反射角
    """
    theta_i = math.radians(request.incident_angle)
    theta_r = theta_i  # 反射角等于入射角

    # 法线向量
    normal = request.surface_normal
    normal_length = math.sqrt(normal[0]**2 + normal[1]**2)
    nx = normal[0] / normal_length
    ny = normal[1] / normal_length

    # 入射光向量（假设从左上射入）
    incident = {
        "x": -math.sin(theta_i),
        "y": math.cos(theta_i),
    }

    # 反射光向量
    reflected = {
        "x": math.sin(theta_i),
        "y": math.cos(theta_i),
    }

    return {
        "incident_angle_deg": request.incident_angle,
        "reflection_angle_deg": math.degrees(theta_r),
        "incident_vector": incident,
        "reflected_vector": reflected,
        "normal_vector": {"x": nx, "y": ny},
    }


def calculate_refraction(request: RefractionRequest) -> Dict:
    """
    计算光的折射（斯涅尔定律）

    n₁sin(θ₁) = n₂sin(θ₂)
    """
    theta_i = math.radians(request.incident_angle)
    n1, n2 = request.n1, request.n2

    # 斯涅尔定律计算折射角
    sin_theta_r = (n1 / n2) * math.sin(theta_i)

    # 检查是否发生全反射
    is_total_reflection = sin_theta_r > 1.0

    if is_total_reflection:
        theta_r = None
        refracted_vector = None
    else:
        theta_r = math.asin(sin_theta_r)
        refracted_vector = {
            "x": math.sin(theta_r),
            "y": math.cos(theta_r),
        }

    # 入射向量
    incident_vector = {
        "x": -math.sin(theta_i),
        "y": math.cos(theta_i),
    }

    return {
        "incident_angle_deg": request.incident_angle,
        "refraction_angle_deg": math.degrees(theta_r) if theta_r is not None else None,
        "n1": n1,
        "n2": n2,
        "incident_vector": incident_vector,
        "refracted_vector": refracted_vector,
        "is_total_reflection": is_total_reflection,
    }


def calculate_total_reflection(request: TotalReflectionRequest) -> Dict:
    """
    计算全反射临界角和现象
    """
    n1, n2 = request.n1, request.n2
    theta_i = math.radians(request.incident_angle)

    # 临界角 θc = arcsin(n₂/n₁)
    if n2 > n1:
        # 光从疏介质进入密介质，不会发生全反射
        critical_angle_deg = None
        is_total_reflection = False
    else:
        critical_angle = math.asin(n2 / n1)
        critical_angle_deg = math.degrees(critical_angle)
        is_total_reflection = theta_i > critical_angle

    # 斯涅尔定律
    sin_theta_r = (n1 / n2) * math.sin(theta_i)
    has_refraction = sin_theta_r <= 1.0

    return {
        "n1": n1,
        "n2": n2,
        "incident_angle_deg": request.incident_angle,
        "critical_angle_deg": critical_angle_deg,
        "is_total_reflection": is_total_reflection,
        "has_refraction": has_refraction,
    }


def calculate_lens_imaging(request: LensImagingRequest) -> Dict:
    """
    计算透镜成像

    透镜成像公式: 1/f = 1/u + 1/v
    放大倍数: M = -v/u = hᵢ/hₒ
    """
    f = request.focal_length
    u = request.object_distance
    h_o = request.object_height

    # 透镜成像公式: 1/f = 1/u + 1/v
    # 解得: v = uf / (u - f)
    if abs(u - f) < 0.01:
        # 物体在焦点上，不成像
        v = float('inf')
        M = float('inf')
        h_i = float('inf')
        image_type = "不成像（物体在焦点上）"
    else:
        v = (u * f) / (u - f)
        M = -v / u
        h_i = M * h_o

        # 判断像的性质
        if request.lens_type == 'convex':
            if v > 0:
                if abs(v) > u:
                    image_type = "倒立、缩小、实像"
                elif abs(v) < u:
                    image_type = "倒立、放大、实像"
                else:
                    image_type = "倒立、等大、实像"
            else:
                image_type = "正立、放大、虚像"
        else:  # concave
            image_type = "正立、缩小、虚像"

    return {
        "lens_type": request.lens_type,
        "focal_length": f,
        "object_distance": u,
        "image_distance": v,
        "magnification": M,
        "object_height": h_o,
        "image_height": h_i,
        "image_type": image_type,
    }


# ============== RESTful API 端点 ==============

@router.post("/reflection")
async def calculate_light_reflection(request: ReflectionRequest):
    """计算光的反射"""
    try:
        result = calculate_reflection(request)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算反射失败: {str(e)}")


@router.post("/refraction")
async def calculate_light_refraction(request: RefractionRequest):
    """计算光的折射"""
    try:
        result = calculate_refraction(request)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算折射失败: {str(e)}")


@router.post("/total-reflection")
async def calculate_total_internal_reflection(request: TotalReflectionRequest):
    """计算全反射"""
    try:
        result = calculate_total_reflection(request)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算全反射失败: {str(e)}")


@router.post("/lens-imaging")
async def calculate_lens_image_formation(request: LensImagingRequest):
    """计算透镜成像"""
    try:
        result = calculate_lens_imaging(request)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算透镜成像失败: {str(e)}")


@router.get("/presets")
async def get_optics_presets():
    """获取光学预设场景"""
    presets = [
        {
            "preset_id": "optics_reflection",
            "name": "光的反射",
            "endpoint": "/reflection",
            "description": "反射定律：入射角等于反射角",
            "params": {
                "incident_angle": 45.0,
                "surface_normal": [0, 1],
            },
        },
        {
            "preset_id": "optics_refraction",
            "name": "光的折射",
            "endpoint": "/refraction",
            "description": "斯涅尔定律：n₁sin(θ₁) = n₂sin(θ₂)",
            "params": {
                "incident_angle": 30.0,
                "n1": 1.0,  # 空气
                "n2": 1.5,  # 玻璃
            },
        },
        {
            "preset_id": "optics_total_reflection",
            "name": "全反射现象",
            "endpoint": "/total-reflection",
            "description": "光从密介质进入疏介质且入射角大于临界角",
            "params": {
                "n1": 1.5,  # 玻璃
                "n2": 1.0,  # 空气
                "incident_angle": 60.0,
            },
        },
        {
            "preset_id": "optics_convex_lens",
            "name": "凸透镜成像",
            "endpoint": "/lens-imaging",
            "description": "凸透镜成像规律",
            "params": {
                "lens_type": "convex",
                "focal_length": 10.0,
                "object_distance": 15.0,
                "object_height": 2.0,
            },
        },
        {
            "preset_id": "optics_concave_lens",
            "name": "凹透镜成像",
            "endpoint": "/lens-imaging",
            "description": "凹透镜成像规律",
            "params": {
                "lens_type": "concave",
                "focal_length": -10.0,
                "object_distance": 15.0,
                "object_height": 2.0,
            },
        },
    ]

    return {
        "success": True,
        "data": {"presets": presets}
    }


@router.get("/theory")
async def get_optics_theory():
    """获取光学理论说明"""
    theory = {
        "title": "光学现象",
        "description": "光的传播规律",

        "reflection": {
            "title": "光的反射",
            "law": "反射定律：入射角等于反射角 θᵢ = θᵣ",
            "characteristics": [
                "反射光线、入射光线、法线在同一平面内",
                "反射角等于入射角",
                "光路可逆",
            ],
        },

        "refraction": {
            "title": "光的折射",
            "law": "斯涅尔定律：n₁sin(θ₁) = n₂sin(θ₂)",
            "formula": "sin(θ₂) = (n₁/n₂)·sin(θ₁)",
            "characteristics": [
                "光从疏介质进入密介质，折射角小于入射角",
                "光从密介质进入疏介质，折射角大于入射角",
            ],
        },

        "total_reflection": {
            "title": "全反射",
            "condition": "光从密介质进入疏介质，且入射角大于临界角",
            "critical_angle": "临界角：θc = arcsin(n₂/n₁)",
            "applications": [
                "光纤通信 - 光信号在光纤内传播",
                "全反射棱镜 - 改变光路",
                "钻石的闪烁 - 全反射产生光泽",
            ],
        },

        "lens_imaging": {
            "title": "透镜成像",
            "formula": "透镜成像公式：1/f = 1/u + 1/v",
            "magnification": "放大倍数：M = -v/u = hᵢ/hₒ",
            "convex_lens": {
                "u > 2f": "倒立、缩小、实像",
                "u = 2f": "倒立、等大、实像",
                "f < u < 2f": "倒立、放大、实像",
                "u < f": "正立、放大、虚像",
            },
            "concave_lens": "正立、缩小、虚像（无论物体在何处）",
        },

        "applications": [
            "光学仪器：显微镜、望远镜、照相机",
            "视力矫正：近视镜、远视镜",
            "照明系统：路灯、车灯、手电筒",
            "光学通信：光纤、光缆",
        ],
    }

    return {
        "success": True,
        "data": theory
    }
