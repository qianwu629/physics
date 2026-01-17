"""
幅频特性曲线 API

物理原理:
- 驱动力: F = F₀cos(ωt)
- 稳态振幅: A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))
- 共振频率: ωᵣ = ω₀√(1 - 2ζ²)
- 最大振幅: A_max ≈ F₀/(2mζω₀²) (在共振时)

用于可视化简谐运动在不同驱动频率下的振幅响应
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Dict, Optional
import math
import numpy as np

router = APIRouter()


# ============== 数据模型 ==============

class AmplitudeFrequencyRequest(BaseModel):
    """幅频特性曲线请求"""
    mass: float = Field(default=1.0, description="物体质量 m (kg)", ge=0.1, le=100)
    spring_constant: float = Field(default=50.0, description="弹簧系数 k (N/m)", ge=1.0, le=1000)
    damping: float = Field(default=0.5, description="阻尼系数 c (N·s/m)", ge=0.0, le=50)
    driving_amplitude: float = Field(default=10.0, description="驱动力幅值 F₀ (N)", ge=0.1, le=100)
    freq_min: float = Field(default=0.1, description="最小驱动频率 (rad/s)", ge=0.01, le=10)
    freq_max: float = Field(default=15.0, description="最大驱动频率 (rad/s)", ge=1.0, le=100)
    num_points: int = Field(default=100, description="采样点数", ge=10, le=1000)


class AmplitudeFrequencyResponse(BaseModel):
    """幅频特性曲线响应"""
    # 输入参数
    mass: float
    spring_constant: float
    damping: float
    driving_amplitude: float

    # 计算的特性参数
    natural_frequency: float  # 固有频率 ω₀ = √(k/m)
    damping_ratio: float  # 阻尼比 ζ = c/(2√(mk))
    resonance_frequency: float  # 共振频率 ωᵣ = ω₀√(1 - 2ζ²)
    max_amplitude: float  # 最大振幅

    # 频率响应数据
    frequencies: List[float]  # 驱动频率数组
    amplitudes: List[float]  # 对应的振幅数组
    phases: List[float]  # 对应的相位差数组

    # 关键点
    resonance_point: Optional[Dict[str, float]]  # 共振点


def calculate_amplitude_frequency_response(request: AmplitudeFrequencyRequest) -> AmplitudeFrequencyResponse:
    """
    计算幅频特性曲线

    物理公式:
    - 固有频率: ω₀ = √(k/m)
    - 阻尼比: ζ = c/(2√(mk))
    - 稳态振幅: A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))
    - 相位差: φ(ω) = arctan(2ζω₀ω / (ω₀² - ω²))

    Args:
        request: 幅频特性请求

    Returns:
        幅频特性响应
    """
    # 提取参数
    m = request.mass
    k = request.spring_constant
    c = request.damping
    F0 = request.driving_amplitude
    freq_min = request.freq_min
    freq_max = request.freq_max
    num_points = request.num_points

    # 计算特性参数
    omega_0 = math.sqrt(k / m)  # 固有频率
    zeta = c / (2 * math.sqrt(m * k))  # 阻尼比

    # 计算共振频率
    if zeta < 1 / math.sqrt(2):
        omega_r = omega_0 * math.sqrt(1 - 2 * zeta**2)
    else:
        omega_r = 0  # 过阻尼，无共振峰

    # 生成频率数组
    frequencies = np.linspace(freq_min, freq_max, num_points)

    # 计算每个频率对应的振幅和相位
    amplitudes = []
    phases = []

    for omega in frequencies:
        # 计算振幅
        # A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))
        denominator = math.sqrt((omega_0**2 - omega**2)**2 + (2 * zeta * omega_0 * omega)**2)
        amplitude = F0 / (m * denominator)
        amplitudes.append(amplitude)

        # 计算相位差
        # φ(ω) = arctan(2ζω₀ω / (ω₀² - ω²))
        if abs(omega_0**2 - omega**2) < 1e-10:
            # 在共振点附近
            phase = math.pi / 2
        else:
            phase = math.atan2(2 * zeta * omega_0 * omega, omega_0**2 - omega**2)
        phases.append(phase)

    # 计算最大振幅
    max_amplitude = max(amplitudes)

    # 找到共振点
    resonance_point = None
    if omega_r > 0 and freq_min <= omega_r <= freq_max:
        # 在共振频率处的振幅
        denominator_r = math.sqrt((omega_0**2 - omega_r**2)**2 + (2 * zeta * omega_0 * omega_r)**2)
        amplitude_r = F0 / (m * denominator_r)

        # 共振处的相位
        phase_r = math.pi / 2

        resonance_point = {
            "frequency": omega_r,
            "amplitude": amplitude_r,
            "phase": phase_r
        }

    return AmplitudeFrequencyResponse(
        mass=m,
        spring_constant=k,
        damping=c,
        driving_amplitude=F0,
        natural_frequency=omega_0,
        damping_ratio=zeta,
        resonance_frequency=omega_r,
        max_amplitude=max_amplitude,
        frequencies=frequencies.tolist(),
        amplitudes=amplitudes,
        phases=phases,
        resonance_point=resonance_point
    )


# ============== RESTful API 端点 ==============

@router.post("/calculate")
async def calculate_amplitude_frequency_curve(request: AmplitudeFrequencyRequest):
    """
    计算幅频特性曲线

    返回简谐运动在不同驱动频率下的振幅响应，
    用于可视化共振现象。

    - **固有频率** ω₀ = √(k/m): 系统在没有阻尼时的自然振动频率
    - **阻尼比** ζ = c/(2√(mk)): 描述阻尼强度的无量纲参数
      - ζ < 1: 欠阻尼（有共振峰）
      - ζ = 1: 临界阻尼
      - ζ > 1: 过阻尼（无共振峰）
    - **共振频率** ωᵣ = ω₀√(1 - 2ζ²): 振幅最大时的驱动频率
    """
    try:
        response = calculate_amplitude_frequency_response(request)
        return {
            "success": True,
            "data": response.model_dump()
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"计算幅频特性曲线失败: {str(e)}"
        )


@router.get("/presets")
async def get_amplitude_frequency_presets():
    """获取预设场景列表"""
    presets = [
        {
            "preset_id": "af_underdamped",
            "name": "欠阻尼幅频特性",
            "description": "小阻尼，明显的共振峰",
            "params": {
                "mass": 1.0,
                "spring_constant": 50.0,
                "damping": 0.5,
                "driving_amplitude": 10.0,
                "freq_min": 0.1,
                "freq_max": 15.0,
                "num_points": 100
            },
            "theory": {
                "natural_frequency": 7.07,  # ω₀ = √(50/1) ≈ 7.07 rad/s
                "damping_ratio": 0.035,  # ζ ≈ 0.035 (欠阻尼)
                "resonance_frequency": 7.06,  # ωᵣ ≈ 7.06 rad/s
                "note": "在共振频率处振幅达到最大值"
            }
        },
        {
            "preset_id": "af_critical",
            "name": "临界阻尼幅频特性",
            "description": "临界阻尼，无明显的共振峰",
            "params": {
                "mass": 1.0,
                "spring_constant": 50.0,
                "damping": 14.14,  # c_critical = 2√(mk) = 2√50 ≈ 14.14
                "driving_amplitude": 10.0,
                "freq_min": 0.1,
                "freq_max": 15.0,
                "num_points": 100
            },
            "theory": {
                "natural_frequency": 7.07,
                "damping_ratio": 1.0,  # ζ = 1 (临界阻尼)
                "resonance_frequency": 0.0,  # 无共振峰
                "note": "临界阻尼，无共振现象"
            }
        },
        {
            "preset_id": "af_overdamped",
            "name": "过阻尼幅频特性",
            "description": "大阻尼，无共振峰",
            "params": {
                "mass": 1.0,
                "spring_constant": 50.0,
                "damping": 20.0,
                "driving_amplitude": 10.0,
                "freq_min": 0.1,
                "freq_max": 15.0,
                "num_points": 100
            },
            "theory": {
                "natural_frequency": 7.07,
                "damping_ratio": 1.41,  # ζ > 1 (过阻尼)
                "resonance_frequency": 0.0,  # 无共振峰
                "note": "过阻尼，振幅随频率单调递减"
            }
        }
    ]

    return {
        "success": True,
        "data": {"presets": presets}
    }


@router.post("/presets/{preset_id}")
async def calculate_from_preset(preset_id: str):
    """从预设计算幅频特性曲线"""
    # 获取预设列表
    presets_response = await get_amplitude_frequency_presets()
    presets = presets_response["data"]["presets"]

    # 查找预设
    preset = next((p for p in presets if p["preset_id"] == preset_id), None)
    if not preset:
        raise HTTPException(
            status_code=404,
            detail=f"预设 {preset_id} 不存在"
        )

    # 创建请求并计算
    request = AmplitudeFrequencyRequest(**preset["params"])
    response = calculate_amplitude_frequency_response(request)

    return {
        "success": True,
        "data": {
            "preset": preset,
            "response": response.model_dump()
        }
    }


@router.get("/theory")
async def get_amplitude_frequency_theory():
    """获取幅频特性的理论说明"""
    theory = {
        "title": "受迫振动的幅频特性",
        "description": "简谐运动在周期性驱动力作用下的振幅-频率响应特性",

        "parameters": {
            "omega_0": {
                "name": "固有频率",
                "symbol": "ω₀",
                "formula": "ω₀ = √(k/m)",
                "unit": "rad/s",
                "description": "系统在没有阻尼时的自然振动频率"
            },
            "zeta": {
                "name": "阻尼比",
                "symbol": "ζ",
                "formula": "ζ = c/(2√(mk))",
                "unit": "无量纲",
                "description": "描述阻尼强度的无量纲参数"
            },
            "omega_r": {
                "name": "共振频率",
                "symbol": "ωᵣ",
                "formula": "ωᵣ = ω₀√(1 - 2ζ²)",
                "unit": "rad/s",
                "description": "振幅达到最大值时的驱动频率（仅当 ζ < 1/√2 时存在）"
            }
        },

        "formulas": {
            "amplitude": {
                "name": "稳态振幅",
                "formula": "A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))",
                "description": "在驱动频率 ω 下的稳态振幅"
            },
            "phase": {
                "name": "相位差",
                "formula": "φ(ω) = arctan(2ζω₀ω / (ω₀² - ω²))",
                "description": "驱动力和位移响应之间的相位差"
            },
            "max_amplitude": {
                "name": "最大振幅（共振时）",
                "formula": "A_max ≈ F₀/(2mζω₀²)",
                "description": "在共振频率处的振幅（欠阻尼情况下）"
            }
        },

        "regimes": {
            "underdamped": {
                "condition": "ζ < 1",
                "description": "欠阻尼",
                "characteristics": "有共振峰，振幅在共振频率处达到最大值"
            },
            "critical": {
                "condition": "ζ = 1",
                "description": "临界阻尼",
                "characteristics": "最快回到平衡位置，无振荡"
            },
            "overdamped": {
                "condition": "ζ > 1",
                "description": "过阻尼",
                "characteristics": "无共振峰，振幅随频率单调递减"
            }
        },

        "applications": [
            "桥梁设计：避免风致共振",
            "建筑物抗震：远离地震主频",
            "音响系统：频率响应分析",
            "机械系统：避免有害振动"
        ]
    }

    return {
        "success": True,
        "data": theory
    }
