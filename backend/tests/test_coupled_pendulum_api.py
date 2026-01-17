"""
耦合摆场景 API 测试

测试 RESTful API 端点和物理精度
"""

import pytest
import math
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


# ============== 预设场景测试 ==============

def test_get_presets():
    """测试获取预设列表"""
    response = client.get("/api/v1/coupled-pendulum/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 3  # 3 个预设

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "coupled_identical" in preset_ids
    assert "coupled_different" in preset_ids
    assert "coupled_strong" in preset_ids


def test_create_scene_from_preset_identical():
    """测试从预设 coupled_identical 创建场景"""
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_identical")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["pendulum1"]["length"] == 2.0
    assert data["params"]["pendulum2"]["length"] == 2.0
    assert data["params"]["spring_constant"] == 5.0

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["natural_frequency"] - 2.21) < 0.1  # ω = √(g/l)

    client.delete(f'/api/v1/coupled-pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_different():
    """测试从预设 coupled_different 创建场景"""
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_different")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["pendulum1"]["length"] == 2.0
    assert data["params"]["pendulum2"]["length"] == 2.5

    theory = data["theory"]
    assert "beat_frequency" in theory
    assert abs(theory["beat_frequency"] - 0.23) < 0.1

    client.delete(f'/api/v1/coupled-pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_strong():
    """测试从预设 coupled_strong 创建场景"""
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_strong")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["spring_constant"] == 20.0  # 强耦合

    client.delete(f'/api/v1/coupled-pendulum/scenes/{data["scene_id"]}')


def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/coupled-pendulum/scenes",
        json={
            "name": "自定义耦合摆",
            "params": {
                "pendulum1": {
                    "length": 2.0,
                    "mass": 1.0,
                    "initial_angle": 0.2
                },
                "pendulum2": {
                    "length": 2.0,
                    "mass": 1.0,
                    "initial_angle": 0.0
                },
                "spring_constant": 10.0,
                "gravity": 9.81
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["spring_constant"] == 10.0

    client.delete(f'/api/v1/coupled-pendulum/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    # 先创建场景
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_identical")
    scene_id = response.json()["scene_id"]

    # 获取场景详情
    response = client.get(f"/api/v1/coupled-pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["scene_id"] == scene_id
    assert data["type"] == "coupled_pendulum"
    assert "params" in data

    client.delete(f'/api/v1/coupled-pendulum/scenes/{scene_id}')


def test_delete_scene():
    """测试删除场景"""
    # 先创建场景
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_identical")
    scene_id = response.json()["scene_id"]

    # 删除场景
    response = client.delete(f"/api/v1/coupled-pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证已删除
    response = client.get(f"/api/v1/coupled-pendulum/scenes/{scene_id}")
    assert response.status_code == 404


def test_coupled_pendulum_physics():
    """测试耦合摆的物理原理"""
    # 创建耦合摆场景
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_identical")
    scene_id = response.json()["scene_id"]

    # 验证理论值
    theory = response.json()["theory"]
    omega = theory["natural_frequency"]

    # ω = √(g/l) = √(9.81/2) ≈ 2.21 rad/s
    assert abs(omega - 2.21) < 0.1

    client.delete(f'/api/v1/coupled-pendulum/scenes/{scene_id}')


def test_initial_angles():
    """测试初始角度设置"""
    response = client.post(
        "/api/v1/coupled-pendulum/scenes",
        json={
            "name": "测试初始角度",
            "params": {
                "pendulum1": {
                    "length": 2.0,
                    "mass": 1.0,
                    "initial_angle": 0.3
                },
                "pendulum2": {
                    "length": 2.0,
                    "mass": 1.0,
                    "initial_angle": -0.2
                },
                "spring_constant": 5.0
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert abs(data["params"]["pendulum1"]["initial_angle"] - 0.3) < 0.001
    assert abs(data["params"]["pendulum2"]["initial_angle"] - (-0.2)) < 0.001

    client.delete(f'/api/v1/coupled-pendulum/scenes/{data["scene_id"]}')


def test_trajectory():
    """测试轨迹记录"""
    response = client.post("/api/v1/coupled-pendulum/presets/coupled_identical")
    scene_id = response.json()["scene_id"]

    # 获取轨迹（初始为空）
    response = client.get(f"/api/v1/coupled-pendulum/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert "trajectory" in data
    assert "scene_id" in data

    client.delete(f'/api/v1/coupled-pendulum/scenes/{scene_id}')


def test_preset_not_found():
    """测试预设不存在的情况"""
    response = client.post("/api/v1/coupled-pendulum/presets/nonexistent_preset")
    assert response.status_code == 404


def test_natural_frequency():
    """测试固有频率公式: ω = √(g/l)"""
    test_cases = [
        (2.0, 2.21),  # l=2, ω≈2.21 rad/s
        (2.5, 1.98),  # l=2.5, ω≈1.98 rad/s
        (3.0, 1.81),  # l=3, ω≈1.81 rad/s
    ]

    for length, expected_omega in test_cases:
        calculated_omega = math.sqrt(9.81 / length)
        assert abs(calculated_omega - expected_omega) < 0.1


def test_beat_frequency():
    """测试拍频公式: ω_beat = |ω₁ - ω₂|"""
    l1 = 2.0
    l2 = 2.5

    omega1 = math.sqrt(9.81 / l1)
    omega2 = math.sqrt(9.81 / l2)
    beat_freq = abs(omega1 - omega2)

    # ω₁ ≈ 2.21 rad/s, ω₂ ≈ 1.98 rad/s
    # ω_beat ≈ 0.23 rad/s
    assert abs(beat_freq - 0.23) < 0.1


def test_energy_conservation():
    """测试能量守恒（简化验证）"""
    # 耦合摆系统的总能量应该守恒
    # E = T + V_g + V_s
    # 这里只验证公式结构
    m1 = m2 = 1.0
    l1 = l2 = 2.0
    g = 9.81
    k = 5.0

    # 假设某个状态
    theta1 = 0.1
    theta2 = 0.05
    omega1 = 0.5
    omega2 = 0.3

    # 动能
    T = 0.5 * m1 * l1**2 * omega1**2 + 0.5 * m2 * l2**2 * omega2**2

    # 重力势能
    V_g = m1 * g * l1 * (1 - math.cos(theta1)) + m2 * g * l2 * (1 - math.cos(theta2))

    # 弹性势能
    delta_x = l2 * math.sin(theta2) - l1 * math.sin(theta1)
    V_s = 0.5 * k * delta_x**2

    # 总能量
    E = T + V_g + V_s

    # 验证能量是正数
    assert E > 0


def test_coupling_term():
    """测试耦合项"""
    # 耦合项: (k/m₁l₁)(sin(θ₂) - sin(θ₁))cos(θ₁)
    k = 5.0
    m1 = 1.0
    l1 = 2.0
    theta1 = 0.1
    theta2 = 0.05

    coupling_term = (k / (m1 * l1)) * (math.sin(theta2) - math.sin(theta1)) * math.cos(theta1)

    # 耦合项应该是负数（θ₂ < θ₁）
    assert coupling_term < 0
