"""
波动与传播 API

物理原理:
- 机械波: y = A·cos(ωt - kx)
- 波速: v = λf = ω/k
- 波的叠加: y = y₁ + y₂
- 驻波: y = 2A·cos(kx)·cos(ωt)
- 多普勒效应: f' = f·(v/(v ± v_s))
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Literal
import math
import numpy as np

router = APIRouter()


# ============== 数据模型 ==============

class MechanicalWaveRequest(BaseModel):
    """机械波参数"""
    amplitude: float = Field(default=1.0, description="振幅 A (m)", ge=0.1, le=10)
    frequency: float = Field(default=1.0, description="频率 f (Hz)", ge=0.1, le=10)
    wave_speed: float = Field(default=5.0, description="波速 v (m/s)", ge=1.0, le=50)
    num_points: int = Field(default=100, description="空间采样点数", ge=10, le=500)
    length: float = Field(default=20.0, description="介质长度 (m)", ge=5.0, le=100)
    duration: float = Field(default=5.0, description="仿真时长 (s)", ge=1.0, le=20)


class WaveSuperpositionRequest(BaseModel):
    """波的叠加参数"""
    wave1_amplitude: float = Field(default=1.0, ge=0.1, le=10)
    wave1_frequency: float = Field(default=1.0, ge=0.1, le=10)
    wave1_phase: float = Field(default=0.0, ge=0, le=2 * math.pi)
    wave2_amplitude: float = Field(default=1.0, ge=0.1, le=10)
    wave2_frequency: float = Field(default=1.0, ge=0.1, le=10)
    wave2_phase: float = Field(default=0.0, ge=0, le=2 * math.pi)
    wave_speed: float = Field(default=5.0, ge=1.0, le=50)
    num_points: int = Field(default=100, ge=10, le=500)
    length: float = Field(default=20.0, ge=5.0, le=100)


class StandingWaveRequest(BaseModel):
    """驻波参数"""
    amplitude: float = Field(default=1.0, description="振幅 (m)", ge=0.1, le=10)
    frequency: float = Field(default=1.0, description="频率 (Hz)", ge=0.1, le=10)
    wave_speed: float = Field(default=5.0, description="波速 (m/s)", ge=1.0, le=50)
    harmonic: int = Field(default=1, description="谐波数 (n=1,2,3...)", ge=1, le=10)
    num_points: int = Field(default=100, ge=10, le=500)
    length: float = Field(default=20.0, ge=5.0, le=100)


class DopplerEffectRequest(BaseModel):
    """多普勒效应参数"""
    source_frequency: float = Field(default=440.0, description="声源频率 (Hz)", ge=20, le=20000)
    wave_speed: float = Field(default=343.0, description="波速 (m/s，空气中声速)", ge=100, le=1500)
    source_velocity: float = Field(default=0.0, description="声源速度 (m/s)", ge=-300, le=300)
    observer_velocity: float = Field(default=0.0, description="观察者速度 (m/s)", ge=-300, le=300)


class WaveTypeRequest(BaseModel):
    """横波/纵波参数"""
    wave_type: Literal['transverse', 'longitudinal'] = Field(default='transverse', description="波动类型")
    amplitude: float = Field(default=1.0, ge=0.1, le=5)
    frequency: float = Field(default=1.0, ge=0.1, le=5)
    wave_speed: float = Field(default=5.0, ge=1.0, le=20)
    num_points: int = Field(default=50, ge=10, le=200)
    length: float = Field(default=10.0, ge=5.0, le=50)


# ============== 计算函数 ==============

def calculate_mechanical_wave(request: MechanicalWaveRequest, t: float) -> Dict:
    """
    计算机械波

    y = A·cos(ωt - kx)
    ω = 2πf
    k = 2π/λ = 2πf/v
    """
    A = request.amplitude
    f = request.frequency
    v = request.wave_speed

    # 角频率和波数
    omega = 2 * math.pi * f
    k = 2 * math.pi * f / v

    # 波长
    wavelength = v / f

    # 生成空间点
    x = np.linspace(0, request.length, request.num_points)

    # 计算位移
    y = A * np.cos(omega * t - k * x)

    return {
        "amplitude": A,
        "frequency": f,
        "wave_speed": v,
        "angular_frequency": omega,
        "wave_number": k,
        "wavelength": wavelength,
        "time": t,
        "x": x.tolist(),
        "y": y.tolist(),
    }


def calculate_wave_superposition(request: WaveSuperpositionRequest, t: float) -> Dict:
    """
    计算波的叠加

    y = y₁ + y₂ = A₁·cos(ωt - kx + φ₁) + A₂·cos(ωt - kx + φ₂)
    """
    v = request.wave_speed

    # 波 1 参数
    A1 = request.wave1_amplitude
    f1 = request.wave1_frequency
    phi1 = request.wave1_phase
    omega1 = 2 * math.pi * f1
    k1 = 2 * math.pi * f1 / v

    # 波 2 参数
    A2 = request.wave2_amplitude
    f2 = request.wave2_frequency
    phi2 = request.wave2_phase
    omega2 = 2 * math.pi * f2
    k2 = 2 * math.pi * f2 / v

    # 生成空间点
    x = np.linspace(0, request.length, request.num_points)

    # 计算两个波
    y1 = A1 * np.cos(omega1 * t - k1 * x + phi1)
    y2 = A2 * np.cos(omega2 * t - k2 * x + phi2)

    # 叠加
    y_sum = y1 + y2

    return {
        "wave1": {
            "amplitude": A1,
            "frequency": f1,
            "phase": phi1,
            "y": y1.tolist(),
        },
        "wave2": {
            "amplitude": A2,
            "frequency": f2,
            "phase": phi2,
            "y": y2.tolist(),
        },
        "superposition": {
            "y": y_sum.tolist(),
        },
        "time": t,
        "x": x.tolist(),
    }


def calculate_standing_wave(request: StandingWaveRequest, t: float) -> Dict:
    """
    计算驻波

    驻波方程: y = 2A·cos(kx)·cos(ωt)
    其中 k = nπ/L (第 n 个谐波)
    """
    A = request.amplitude
    f = request.frequency
    v = request.wave_speed
    n = request.harmonic

    # 角频率
    omega = 2 * math.pi * f

    # 波数（驻波条件：k = nπ/L）
    k = n * math.pi / request.length

    # 波长（驻波中）
    wavelength = 2 * request.length / n

    # 生成空间点
    x = np.linspace(0, request.length, request.num_points)

    # 计算驻波
    y = 2 * A * np.cos(k * x) * np.cos(omega * t)

    # 波节和波腹位置
    nodes = [i * request.length / n for i in range(n + 1)]
    antinodes = [(i + 0.5) * request.length / n for i in range(n)]

    return {
        "amplitude": A,
        "frequency": f,
        "harmonic": n,
        "wavelength": wavelength,
        "angular_frequency": omega,
        "wave_number": k,
        "nodes": nodes,
        "antinodes": antinodes,
        "time": t,
        "x": x.tolist(),
        "y": y.tolist(),
    }


def calculate_doppler_effect(request: DopplerEffectRequest) -> Dict:
    """
    计算多普勒效应

    观察者接收到的频率:
    f' = f · (v + v_o) / (v - v_s)

    其中:
    - f: 声源频率
    - v: 波速
    - v_o: 观察者速度（朝向声源为正）
    - v_s: 声源速度（朝向观察者为正）
    """
    f = request.source_frequency
    v = request.wave_speed
    v_o = request.observer_velocity
    v_s = request.source_velocity

    # 观察者接收到的频率
    f_observed = f * (v + v_o) / (v - v_s)

    # 频率变化
    delta_f = f_observed - f

    # 频率变化百分比
    delta_f_percent = (delta_f / f) * 100

    # 波长变化
    lambda_source = v / f
    lambda_observed = v / f_observed

    return {
        "source_frequency": f,
        "observed_frequency": f_observed,
        "frequency_shift": delta_f,
        "frequency_shift_percent": delta_f_percent,
        "wavelength_source": lambda_source,
        "wavelength_observed": lambda_observed,
        "wave_speed": v,
        "source_velocity": v_s,
        "observer_velocity": v_o,
    }


def calculate_wave_type(request: WaveTypeRequest, t: float) -> Dict:
    """
    计算横波或纵波

    横波: 质点振动方向垂直于传播方向
    纵波: 质点振动方向平行于传播方向
    """
    A = request.amplitude
    f = request.frequency
    v = request.wave_speed

    omega = 2 * math.pi * f
    k = 2 * math.pi * f / v
    wavelength = v / f

    # 平衡位置
    x_equilibrium = np.linspace(0, request.length, request.num_points)

    if request.wave_type == 'transverse':
        # 横波: y 方向振动
        displacement = A * np.cos(omega * t - k * x_equilibrium)

        return {
            "wave_type": "transverse",
            "description": "横波：质点振动方向垂直于波传播方向",
            "equilibrium_x": x_equilibrium.tolist(),
            "displacement_y": displacement.tolist(),
            "amplitude": A,
            "frequency": f,
            "wavelength": wavelength,
            "time": t,
        }
    else:
        # 纵波: x 方向振动（疏密波）
        displacement = A * np.cos(omega * t - k * x_equilibrium)
        x_actual = x_equilibrium + displacement

        # 密度（用于可视化疏密）
        strain = -A * k * np.sin(omega * t - k * x_equilibrium)

        return {
            "wave_type": "longitudinal",
            "description": "纵波：质点振动方向平行于波传播方向",
            "equilibrium_x": x_equilibrium.tolist(),
            "actual_x": x_actual.tolist(),
            "displacement": displacement.tolist(),
            "strain": strain.tolist(),
            "amplitude": A,
            "frequency": f,
            "wavelength": wavelength,
            "time": t,
        }


# ============== RESTful API 端点 ==============

@router.post("/mechanical")
async def simulate_mechanical_wave(request: MechanicalWaveRequest, time: float = 0.0):
    """模拟机械波传播"""
    try:
        result = calculate_mechanical_wave(request, time)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算机械波失败: {str(e)}")


@router.post("/superposition")
async def simulate_wave_superposition(request: WaveSuperpositionRequest, time: float = 0.0):
    """模拟波的叠加"""
    try:
        result = calculate_wave_superposition(request, time)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算波的叠加失败: {str(e)}")


@router.post("/standing")
async def simulate_standing_wave(request: StandingWaveRequest, time: float = 0.0):
    """模拟驻波"""
    try:
        result = calculate_standing_wave(request, time)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算驻波失败: {str(e)}")


@router.post("/doppler")
async def calculate_doppler(request: DopplerEffectRequest):
    """计算多普勒效应"""
    try:
        result = calculate_doppler_effect(request)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算多普勒效应失败: {str(e)}")


@router.post("/wave-type")
async def simulate_wave_type(request: WaveTypeRequest, time: float = 0.0):
    """模拟横波或纵波"""
    try:
        result = calculate_wave_type(request, time)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算波动类型失败: {str(e)}")


@router.get("/presets")
async def get_wave_presets():
    """获取波动预设场景"""
    presets = [
        {
            "preset_id": "wave_mechanical",
            "name": "机械波传播",
            "endpoint": "/mechanical",
            "description": "展示简谐波在介质中的传播",
            "params": {
                "amplitude": 1.0,
                "frequency": 1.0,
                "wave_speed": 5.0,
                "num_points": 100,
                "length": 20.0,
                "duration": 5.0,
            },
        },
        {
            "preset_id": "wave_interference",
            "name": "波的干涉",
            "endpoint": "/superposition",
            "description": "两列同频率波的叠加产生干涉",
            "params": {
                "wave1_amplitude": 1.0,
                "wave1_frequency": 1.0,
                "wave1_phase": 0.0,
                "wave2_amplitude": 1.0,
                "wave2_frequency": 1.0,
                "wave2_phase": 0.0,
                "wave_speed": 5.0,
                "num_points": 100,
                "length": 20.0,
            },
        },
        {
            "preset_id": "wave_standing",
            "name": "驻波",
            "endpoint": "/standing",
            "description": "两端固定弦的驻波",
            "params": {
                "amplitude": 1.0,
                "frequency": 2.0,
                "wave_speed": 10.0,
                "harmonic": 2,
                "num_points": 100,
                "length": 10.0,
            },
        },
        {
            "preset_id": "wave_doppler",
            "name": "多普勒效应",
            "endpoint": "/doppler",
            "description": "声源运动时频率的变化",
            "params": {
                "source_frequency": 440.0,
                "wave_speed": 343.0,
                "source_velocity": 30.0,
                "observer_velocity": 0.0,
            },
        },
        {
            "preset_id": "wave_transverse",
            "name": "横波",
            "endpoint": "/wave-type",
            "description": "质点垂直于传播方向振动",
            "params": {
                "wave_type": "transverse",
                "amplitude": 1.0,
                "frequency": 1.0,
                "wave_speed": 5.0,
                "num_points": 50,
                "length": 10.0,
            },
        },
        {
            "preset_id": "wave_longitudinal",
            "name": "纵波",
            "endpoint": "/wave-type",
            "description": "质点平行于传播方向振动（疏密波）",
            "params": {
                "wave_type": "longitudinal",
                "amplitude": 0.5,
                "frequency": 1.0,
                "wave_speed": 5.0,
                "num_points": 50,
                "length": 10.0,
            },
        },
    ]

    return {
        "success": True,
        "data": {"presets": presets}
    }


@router.get("/theory")
async def get_wave_theory():
    """获取波动理论说明"""
    theory = {
        "title": "波动与传播",
        "description": "机械波在介质中的传播规律",

        "basic_concepts": {
            "wave": "波是振动在介质中的传播",
            "transverse_wave": "横波：质点振动方向垂直于波传播方向",
            "longitudinal_wave": "纵波：质点振动方向平行于波传播方向",
        },

        "parameters": {
            "amplitude": {"symbol": "A", "unit": "m", "description": "振幅，质点最大位移"},
            "frequency": {"symbol": "f", "unit": "Hz", "description": "频率，单位时间内振动次数"},
            "period": {"symbol": "T", "unit": "s", "formula": "T = 1/f", "description": "周期"},
            "wavelength": {"symbol": "λ", "unit": "m", "formula": "λ = v/f", "description": "波长，相邻同相点距离"},
            "wave_speed": {"symbol": "v", "unit": "m/s", "formula": "v = λf", "description": "波速"},
            "angular_frequency": {"symbol": "ω", "unit": "rad/s", "formula": "ω = 2πf", "description": "角频率"},
            "wave_number": {"symbol": "k", "unit": "rad/m", "formula": "k = 2π/λ", "description": "波数"},
        },

        "wave_equation": {
            "simple": "y = A·cos(ωt - kx)",
            "description": "简谐波方程，描述沿 x 轴正方向传播的波",
        },

        "superposition": {
            "principle": "叠加原理：当两列波相遇时，介质中质点的位移等于两列波单独传播时引起位移的矢量和",
            "formula": "y = y₁ + y₂",
            "interference": "干涉：频率相同、相位差恒定的波叠加形成稳定的干涉图样",
            "standing_wave": "驻波：两列振幅相同、相反方向传播的波叠加形成",
            "standing_formula": "y = 2A·cos(kx)·cos(ωt)",
        },

        "doppler_effect": {
            "description": "当波源和观察者有相对运动时，观察者接收到的频率会发生变化",
            "formula": "f' = f·(v + v_o)/(v - v_s)",
            "notes": [
                "声源朝向观察者运动：频率升高",
                "声源远离观察者运动：频率降低",
                "观察者朝向声源运动：频率升高",
                "观察者远离声源运动：频率降低",
            ],
        },

        "applications": [
            "声学：声音传播、音乐、噪声控制",
            "光学：光的干涉、衍射、偏振",
            "通信：无线电波传输、光纤通信",
            "地震学：地震波传播、抗震设计",
            "医学：超声波成像、治疗",
        ],
    }

    return {
        "success": True,
        "data": theory
    }
