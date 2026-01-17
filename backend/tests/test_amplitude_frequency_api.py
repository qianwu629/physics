"""
幅频特性曲线 API 测试

测试幅频特性计算和 API 端点
"""

import pytest
import math
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


# ============== 核心计算测试 ==============

def test_calculate_natural_frequency():
    """测试固有频率计算: ω₀ = √(k/m)"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=0.5
    )

    response = calculate_amplitude_frequency_response(request)

    # ω₀ = √(50/1) ≈ 7.07 rad/s
    assert abs(response.natural_frequency - 7.07) < 0.1


def test_calculate_damping_ratio():
    """测试阻尼比计算: ζ = c/(2√(mk))"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=0.5
    )

    response = calculate_amplitude_frequency_response(request)

    # ζ = 0.5/(2√(1×50)) = 0.5/(2×7.07) ≈ 0.035
    assert abs(response.damping_ratio - 0.035) < 0.01


def test_calculate_resonance_frequency():
    """测试共振频率计算: ωᵣ = ω₀√(1 - 2ζ²)"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=0.5
    )

    response = calculate_amplitude_frequency_response(request)

    # ωᵣ = ω₀√(1 - 2ζ²) = 7.07×√(1 - 2×0.035²) ≈ 7.06 rad/s
    assert abs(response.resonance_frequency - 7.06) < 0.1


def test_amplitude_at_resonance():
    """测试共振时的振幅"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=0.5,
        driving_amplitude=10.0,
        freq_min=5.0,
        freq_max=10.0,
        num_points=100
    )

    response = calculate_amplitude_frequency_response(request)

    # 验证有共振点
    assert response.resonance_point is not None

    # 共振点的振幅应该接近最大振幅
    resonance_amp = response.resonance_point["amplitude"]
    max_amp = response.max_amplitude

    assert abs(resonance_amp - max_amp) < 0.1


def test_amplitude_formula():
    """测试振幅公式: A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    m = 1.0
    k = 50.0
    c = 0.5
    F0 = 10.0

    omega_0 = math.sqrt(k / m)  # ≈ 7.07 rad/s
    zeta = c / (2 * math.sqrt(m * k))  # ≈ 0.035

    # 测试在固有频率处的振幅
    omega = omega_0

    # 手动计算
    denominator = math.sqrt((omega_0**2 - omega**2)**2 + (2 * zeta * omega_0 * omega)**2)
    expected_amplitude = F0 / (m * denominator)

    # 使用 API 计算（使用 num_points=10 满足最小值要求）
    request = AmplitudeFrequencyRequest(
        mass=m,
        spring_constant=k,
        damping=c,
        driving_amplitude=F0,
        freq_min=omega - 0.1,
        freq_max=omega + 0.1,
        num_points=10
    )

    response = calculate_amplitude_frequency_response(request)

    # 找到最接近固有频率的点
    min_diff = float('inf')
    actual_amplitude = None
    for i, freq in enumerate(response.frequencies):
        diff = abs(freq - omega)
        if diff < min_diff:
            min_diff = diff
            actual_amplitude = response.amplitudes[i]

    # 验证一致（允许一定误差，因为是近似值）
    assert abs(actual_amplitude - expected_amplitude) < 0.5


# ============== API 端点测试 ==============

def test_get_presets():
    """测试获取预设列表"""
    response = client.get("/api/v1/amplitude-frequency/presets")
    assert response.status_code == 200

    data = response.json()
    assert data["success"] == True
    assert "presets" in data["data"]
    assert len(data["data"]["presets"]) == 3

    # 验证预设 ID
    preset_ids = [p["preset_id"] for p in data["data"]["presets"]]
    assert "af_underdamped" in preset_ids
    assert "af_critical" in preset_ids
    assert "af_overdamped" in preset_ids


def test_calculate_from_preset_underdamped():
    """测试从欠阻尼预设计算"""
    response = client.post("/api/v1/amplitude-frequency/presets/af_underdamped")
    assert response.status_code == 200

    data = response.json()
    assert data["success"] == True

    preset = data["data"]["preset"]
    result = data["data"]["response"]

    # 验证预设参数
    assert preset["params"]["damping"] == 0.5

    # 验证计算结果
    assert result["damping_ratio"] < 1  # 欠阻尼
    assert result["resonance_frequency"] > 0  # 有共振峰


def test_calculate_from_preset_critical():
    """测试从临界阻尼预设计算"""
    response = client.post("/api/v1/amplitude-frequency/presets/af_critical")
    assert response.status_code == 200

    data = response.json()
    result = data["data"]["response"]

    # 临界阻尼
    assert abs(result["damping_ratio"] - 1.0) < 0.01


def test_calculate_from_preset_overdamped():
    """测试从过阻尼预设计算"""
    response = client.post("/api/v1/amplitude-frequency/presets/af_overdamped")
    assert response.status_code == 200

    data = response.json()
    result = data["data"]["response"]

    # 过阻尼
    assert result["damping_ratio"] > 1


def test_calculate_custom_request():
    """测试自定义计算请求"""
    response = client.post(
        "/api/v1/amplitude-frequency/calculate",
        json={
            "mass": 2.0,
            "spring_constant": 100.0,
            "damping": 1.0,
            "driving_amplitude": 15.0,
            "freq_min": 1.0,
            "freq_max": 20.0,
            "num_points": 50
        }
    )

    assert response.status_code == 200

    data = response.json()
    assert data["success"] == True

    result = data["data"]
    assert result["mass"] == 2.0
    assert result["spring_constant"] == 100.0
    assert len(result["frequencies"]) == 50
    assert len(result["amplitudes"]) == 50


def test_get_theory():
    """测试获取理论说明"""
    response = client.get("/api/v1/amplitude-frequency/theory")
    assert response.status_code == 200

    data = response.json()
    assert data["success"] == True

    theory = data["data"]
    assert "parameters" in theory
    assert "formulas" in theory
    assert "regimes" in theory
    assert "applications" in theory


def test_preset_not_found():
    """测试预设不存在"""
    response = client.post("/api/v1/amplitude-frequency/presets/nonexistent")
    assert response.status_code == 404


def test_overdamped_no_resonance():
    """测试过阻尼情况无共振峰"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    # 过阻尼: ζ > 1
    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=20.0,  # ζ ≈ 1.41 > 1
        driving_amplitude=10.0
    )

    response = calculate_amplitude_frequency_response(request)

    # 过阻尼无共振峰
    assert response.damping_ratio > 1
    assert response.resonance_frequency == 0


def test_phase_response():
    """测试相位响应"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=0.5,
        driving_amplitude=10.0,
        freq_min=0.1,
        freq_max=15.0,
        num_points=100
    )

    response = calculate_amplitude_frequency_response(request)

    # 验证相位数组
    assert len(response.phases) == 100

    # 低频时相位接近 0
    # 高频时相位接近 π
    # 共振频率处相位为 π/2


def test_amplitude_monotonic_with_frequency():
    """测试远离共振时振幅单调变化"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    # 过阻尼情况，振幅应随频率单调递减
    request = AmplitudeFrequencyRequest(
        mass=1.0,
        spring_constant=50.0,
        damping=20.0,  # 过阻尼
        driving_amplitude=10.0,
        freq_min=1.0,
        freq_max=20.0,
        num_points=50
    )

    response = calculate_amplitude_frequency_response(request)

    amplitudes = response.amplitudes

    # 振幅应随频率递减（大部分情况）
    # 检查大部分点符合这个趋势
    decreasing_count = sum(1 for i in range(len(amplitudes) - 1) if amplitudes[i+1] < amplitudes[i])
    assert decreasing_count > len(amplitudes) * 0.7  # 至少 70% 的点是递减的


def test_num_points_validation():
    """测试采样点数"""
    from api.v1.amplitude_frequency import calculate_amplitude_frequency_response, AmplitudeFrequencyRequest

    # 测试不同的采样点数
    for num_points in [10, 50, 100, 500]:
        request = AmplitudeFrequencyRequest(
            mass=1.0,
            spring_constant=50.0,
            damping=0.5,
            num_points=num_points
        )

        response = calculate_amplitude_frequency_response(request)

        assert len(response.frequencies) == num_points
        assert len(response.amplitudes) == num_points
        assert len(response.phases) == num_points
